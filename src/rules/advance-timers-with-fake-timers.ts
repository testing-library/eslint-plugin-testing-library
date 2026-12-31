import { DefinitionType } from '@typescript-eslint/scope-manager';
import { AST_NODE_TYPES, ASTUtils } from '@typescript-eslint/utils';

import { createTestingLibraryRule } from '../create-testing-library-rule';
import {
	findClosestFunctionExpressionNode,
	isArrayExpression,
	isCallExpression,
	isExpressionStatement,
	isImportDefaultSpecifier,
	isImportDeclaration,
	isImportSpecifier,
	isLiteral,
	isMemberExpression,
	isObjectExpression,
	isProperty,
} from '../node-utils';
import { getScope, USER_EVENT_MODULE } from '../utils';

import type { TSESTree } from '@typescript-eslint/utils';

export type MessageIds = 'missingAdvanceTimers';
type Owner = ReturnType<typeof findClosestFunctionExpressionNode>;
type Phase = 'beforeAll' | 'beforeEach' | 'test';
interface PendingSetup {
	callee: TSESTree.MemberExpression;
	suite: Owner;
	phase: Phase;
	previousHook?: boolean;
}

// Nested or conditional calls invalidate earlier state, but cannot establish
// that the timer switch or hook registration will actually run.
function isDirect(node: TSESTree.Node, owner: Owner) {
	return (
		owner?.body === node ||
		(isExpressionStatement(node.parent) &&
			(owner
				? node.parent.parent === owner.body
				: node.parent.parent.type === AST_NODE_TYPES.Program))
	);
}

// Only report when both the timer configuration and the absence of an
// advanceTimers callback are known. An options variable or spread can supply it.
function needsAdvanceTimers(
	call: TSESTree.CallExpression,
	target: 'jest' | 'userEvent'
) {
	const [options] = call.arguments;
	if (!options) return true;
	if (!isObjectExpression(options)) return false;

	return options.properties.every((property) => {
		if (!isProperty(property)) return false;
		const key = ASTUtils.getPropertyName(property);
		if (key === null) return false;
		const { value } = property;
		if (key === 'advanceTimers') {
			// Jest also calls its automatic clock option "advanceTimers".
			return target === 'jest' && isLiteral(value) && value.value === false;
		}
		if (target === 'userEvent' && key === 'delay') {
			return isLiteral(value) && typeof value.value === 'number';
		}
		if (target === 'jest' && key === 'doNotFake') {
			return (
				isArrayExpression(value) &&
				value.elements.every(
					(item) => isLiteral(item) && item.value !== 'setTimeout'
				)
			);
		}
		return true;
	});
}

export default createTestingLibraryRule<[], MessageIds>({
	name: 'advance-timers-with-fake-timers',
	meta: {
		type: 'problem',
		docs: {
			description:
				'Require `advanceTimers` in `userEvent.setup()` with Jest fake timers',
			recommendedConfig: {
				dom: false,
				angular: false,
				react: false,
				vue: false,
				svelte: false,
				marko: false,
			},
		},
		messages: {
			missingAdvanceTimers:
				'Provide the `advanceTimers` option to `userEvent.setup()` when using Jest fake timers to prevent test timeouts.',
		},
		schema: [],
	},
	defaultOptions: [],

	create(context, _, helpers) {
		// A missing entry inherits the surrounding timer state. False also
		// covers cases where the active clock is uncertain.
		const timers = new Map<Owner, boolean>();
		const hooks = new Map<
			Owner,
			{ beforeAll?: boolean; beforeEach?: boolean }
		>();
		const pending: PendingSetup[] = [];

		function binding(id: TSESTree.Identifier) {
			return ASTUtils.findVariable(getScope(context, id), id)?.defs[0];
		}

		function jestName(id: TSESTree.Identifier) {
			const def = binding(id);
			if (!def) return id.name;
			if (
				def.type === DefinitionType.ImportBinding &&
				isImportDeclaration(def.parent) &&
				def.parent.source.value === '@jest/globals' &&
				isImportSpecifier(def.node) &&
				ASTUtils.isIdentifier(def.node.imported)
			) {
				return def.node.imported.name;
			}
		}

		function isUserEvent(id: TSESTree.Identifier) {
			const def = binding(id);
			if (
				def?.type !== DefinitionType.ImportBinding ||
				!isImportDeclaration(def.parent)
			) {
				return false;
			}
			const source = def.parent.source.value;
			if (isImportDefaultSpecifier(def.node)) {
				return source === USER_EVENT_MODULE;
			}
			return (
				isImportSpecifier(def.node) &&
				ASTUtils.isIdentifier(def.node.imported) &&
				def.node.imported.name === 'userEvent' &&
				(source === USER_EVENT_MODULE ||
					source === helpers.getCustomModuleImportName())
			);
		}

		function callbackName(owner: Owner) {
			if (!owner || !isCallExpression(owner.parent)) return;
			const { callee } = owner.parent;
			if (ASTUtils.isIdentifier(callee)) return jestName(callee);
			if (isMemberExpression(callee) && ASTUtils.isIdentifier(callee.object)) {
				return jestName(callee.object);
			}
		}

		// Jest runs all enclosing beforeAll hooks, then beforeEach hooks
		// from the outside in. The nearest setting in each phase wins.
		function usesFakeTimers({
			suite,
			phase,
			previousHook,
		}: PendingSetup): boolean {
			let direct: boolean | undefined;
			let beforeAll: boolean | undefined;
			let beforeEach: boolean | undefined;
			let current = suite;
			for (;;) {
				const state = hooks.get(current);
				// Inside a hook, only earlier hooks in that phase have run.
				beforeEach ??=
					current === suite && phase === 'beforeEach'
						? previousHook
						: state?.beforeEach;
				beforeAll ??=
					current === suite && phase === 'beforeAll'
						? previousHook
						: state?.beforeAll;
				direct ??= timers.get(current);
				if (!current) break;
				if (callbackName(current) !== 'describe') return false;
				current = findClosestFunctionExpressionNode(current.parent);
			}
			if (phase !== 'beforeAll' && beforeEach !== undefined) return beforeEach;
			return beforeAll ?? direct ?? false;
		}

		function recordTimer(node: TSESTree.CallExpression, manual: boolean) {
			const owner = findClosestFunctionExpressionNode(node);
			const active = manual && isDirect(node, owner);
			timers.set(owner, active);
			const hook = callbackName(owner);
			if (owner && (hook === 'beforeEach' || hook === 'beforeAll')) {
				const suite = findClosestFunctionExpressionNode(owner.parent);
				hooks.set(suite, {
					...hooks.get(suite),
					[hook]: active && isDirect(owner.parent, suite),
				});
			}
		}

		return {
			CallExpression(node) {
				const { callee } = node;
				if (
					!isMemberExpression(callee) ||
					!ASTUtils.isIdentifier(callee.object)
				) {
					return;
				}
				const method = ASTUtils.getPropertyName(callee);
				if (
					(method === 'useFakeTimers' || method === 'useRealTimers') &&
					jestName(callee.object) === 'jest'
				) {
					recordTimer(
						node,
						method === 'useFakeTimers' && needsAdvanceTimers(node, 'jest')
					);
					return;
				}
				if (
					method !== 'setup' ||
					!isUserEvent(callee.object) ||
					!needsAdvanceTimers(node, 'userEvent')
				) {
					return;
				}

				const owner = findClosestFunctionExpressionNode(node);
				const local = timers.get(owner);
				if (local) {
					context.report({ node: callee, messageId: 'missingAdvanceTimers' });
				} else if (owner && local === undefined) {
					const name = callbackName(owner);
					const suite = findClosestFunctionExpressionNode(owner.parent);
					if (name === 'test' || name === 'it') {
						pending.push({ callee, suite, phase: 'test' });
					} else if (name === 'beforeAll' || name === 'beforeEach') {
						pending.push({
							callee,
							suite,
							phase: name,
							previousHook: hooks.get(suite)?.[name],
						});
					}
				}
			},
			// A beforeEach declared after a test still runs before it.
			'Program:exit'() {
				for (const setup of pending) {
					if (usesFakeTimers(setup)) {
						context.report({
							node: setup.callee,
							messageId: 'missingAdvanceTimers',
						});
					}
				}
			},
		};
	},
});
