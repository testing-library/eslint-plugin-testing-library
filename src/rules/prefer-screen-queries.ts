import { DefinitionType } from '@typescript-eslint/scope-manager';
import { ASTUtils } from '@typescript-eslint/utils';

import { createTestingLibraryRule } from '../create-testing-library-rule';
import {
	findClosestFunctionExpressionNode,
	getDeepestIdentifierNode,
	getFunctionName,
	getInnermostReturningFunction,
	isCallExpression,
	isMemberExpression,
	isObjectExpression,
	isObjectPattern,
	isProperty,
} from '../node-utils';
import { getScope, resolveToTestingLibraryFn } from '../utils';

import type { TSESTree } from '@typescript-eslint/utils';

const RULE_NAME = 'prefer-screen-queries';
export type MessageIds = 'preferScreenQueries';
type Options = [];

const ALLOWED_RENDER_PROPERTIES_FOR_DESTRUCTURING = [
	'container',
	'baseElement',
];

function usesContainerOrBaseElement(node: TSESTree.CallExpression) {
	const secondArgument = node.arguments[1];
	return (
		isObjectExpression(secondArgument) &&
		secondArgument.properties.some(
			(property) =>
				isProperty(property) &&
				ASTUtils.isIdentifier(property.key) &&
				ALLOWED_RENDER_PROPERTIES_FOR_DESTRUCTURING.includes(property.key.name)
		)
	);
}

export default createTestingLibraryRule<Options, MessageIds>({
	name: RULE_NAME,
	meta: {
		type: 'suggestion',
		docs: {
			description: 'Suggest using `screen` while querying',
			recommendedConfig: {
				dom: 'error',
				angular: 'error',
				react: 'error',
				vue: 'error',
				svelte: 'error',
				marko: 'error',
			},
		},
		messages: {
			preferScreenQueries:
				'Avoid destructuring queries from `render` result, use `screen.{{ name }}` instead',
		},
		schema: [],
	},
	defaultOptions: [],

	create(context, _, helpers) {
		const renderWrapperNames: string[] = [];

		function detectRenderWrapper(node: TSESTree.Identifier): void {
			const innerFunction = getInnermostReturningFunction(context, node);

			if (innerFunction) {
				renderWrapperNames.push(getFunctionName(innerFunction));
			}
		}

		function isReportableRender(node: TSESTree.Identifier): boolean {
			return (
				helpers.isRenderUtil(node) || renderWrapperNames.includes(node.name)
			);
		}

		function reportInvalidUsage(node: TSESTree.Identifier) {
			context.report({
				node,
				messageId: 'preferScreenQueries',
				data: {
					name: node.name,
				},
			});
		}

		function saveSafeDestructuredQueries(node: TSESTree.VariableDeclarator) {
			if (isObjectPattern(node.id)) {
				for (const property of node.id.properties) {
					if (
						isProperty(property) &&
						ASTUtils.isIdentifier(property.key) &&
						helpers.isBuiltInQuery(property.key)
					) {
						safeDestructuredQueries.push(property.key.name);
					}
				}
			}
		}

		function getLocalDefinition(identifier: TSESTree.Identifier) {
			const variable = ASTUtils.findVariable(
				getScope(context, identifier),
				identifier
			);
			if (
				variable?.defs.length === 1 &&
				!variable.references.some((ref) => ref.isWrite() && !ref.init)
			) {
				const definition = variable.defs[0];
				if (
					definition?.type === DefinitionType.Variable ||
					definition?.type === DefinitionType.FunctionName
				) {
					return definition;
				}
			}
		}

		function isScopedCall(value: TSESTree.Node | null) {
			return (
				isCallExpression(value) &&
				ASTUtils.isIdentifier(value.callee) &&
				(value.callee.name === 'within' ||
					(isReportableRender(value.callee) &&
						usesContainerOrBaseElement(value)))
			);
		}

		function isScopedValue(value: TSESTree.Node) {
			if (!ASTUtils.isIdentifier(value)) return isScopedCall(value);
			const definition = getLocalDefinition(value)?.node;
			return (
				ASTUtils.isVariableDeclarator(definition) &&
				ASTUtils.isIdentifier(definition.id) &&
				isScopedCall(definition.init)
			);
		}

		function hasScopedProperty(result: TSESTree.Node | null, key: string) {
			if (!isObjectExpression(result)) return false;
			// Later properties win. A spread or an unknown key could replace this value.
			for (const property of [...result.properties].reverse()) {
				if (!isProperty(property)) break;
				const name = ASTUtils.getPropertyName(property);
				if (name === null) break;
				if (name === key)
					return property.kind === 'init' && isScopedValue(property.value);
			}
			return false;
		}

		function isScopedReceiver(receiver: TSESTree.Identifier): boolean {
			const definition = getLocalDefinition(receiver);
			if (!definition || !ASTUtils.isVariableDeclarator(definition.node)) {
				return false;
			}
			const { id, init } = definition.node;
			if (ASTUtils.isIdentifier(id)) return isScopedCall(init);

			const binding = definition.name.parent;
			const call = ASTUtils.isAwaitExpression(init) ? init.argument : init;
			if (
				!isProperty(binding) ||
				binding.parent !== id ||
				!isCallExpression(call) ||
				!ASTUtils.isIdentifier(call.callee)
			) {
				return false;
			}
			const key = ASTUtils.getPropertyName(binding);
			const declaration = getLocalDefinition(call.callee)?.node;
			const helper = ASTUtils.isVariableDeclarator(declaration)
				? declaration.init
				: declaration;
			if (
				key === null ||
				!helper ||
				!ASTUtils.isFunction(helper) ||
				(helper.async && !ASTUtils.isAwaitExpression(init)) ||
				helper.generator
			) {
				return false;
			}
			const results = helper.expression
				? [helper.body]
				: helperReturns.get(helper);
			return (
				results !== undefined &&
				results.length > 0 &&
				results.every((result) => hasScopedProperty(result, key))
			);
		}

		// keep here those queries which are safe and shouldn't be reported
		// (from within, from render + container/base element, not related to TL, etc)
		const safeDestructuredQueries: string[] = [];
		const helperReturns = new Map<
			TSESTree.Node,
			(TSESTree.Expression | null)[]
		>();
		const memberQueries = new Map<TSESTree.Identifier, TSESTree.Identifier>();

		return {
			ReturnStatement(node) {
				const helper = findClosestFunctionExpressionNode(node.parent);
				if (helper) {
					const results = helperReturns.get(helper) ?? [];
					results.push(node.argument);
					helperReturns.set(helper, results);
				}
			},
			VariableDeclarator(node) {
				if (
					!isCallExpression(node.init) ||
					!ASTUtils.isIdentifier(node.init.callee)
				) {
					return;
				}

				if (!isReportableRender(node.init.callee) || isScopedCall(node.init)) {
					saveSafeDestructuredQueries(node);
				}
			},
			CallExpression(node) {
				const identifierNode = getDeepestIdentifierNode(node);

				if (!identifierNode) {
					return;
				}

				if (helpers.isRenderUtil(identifierNode)) {
					detectRenderWrapper(identifierNode);
				}

				if (!helpers.isBuiltInQuery(identifierNode)) {
					return;
				}

				if (!isMemberExpression(identifierNode.parent)) {
					const isSafeDestructuredQuery = safeDestructuredQueries.some(
						(queryName) => queryName === identifierNode.name
					);
					if (isSafeDestructuredQuery) {
						return;
					}

					reportInvalidUsage(identifierNode);
					return;
				}

				const memberExpressionNode = identifierNode.parent;
				if (
					isCallExpression(memberExpressionNode.object) &&
					ASTUtils.isIdentifier(memberExpressionNode.object.callee) &&
					memberExpressionNode.object.callee.name !== 'within' &&
					isReportableRender(memberExpressionNode.object.callee) &&
					!usesContainerOrBaseElement(memberExpressionNode.object)
				) {
					reportInvalidUsage(identifierNode);
					return;
				}
				const testingLibraryFn = resolveToTestingLibraryFn(node, context);
				if (
					ASTUtils.isIdentifier(memberExpressionNode.object) &&
					memberExpressionNode.object.name !== 'screen' &&
					testingLibraryFn?.original !== 'screen'
				) {
					memberQueries.set(identifierNode, memberExpressionNode.object);
				}
			},
			'Program:exit'() {
				// A function declaration can appear after the test that calls it.
				for (const [query, receiver] of memberQueries) {
					if (!isScopedReceiver(receiver)) reportInvalidUsage(query);
				}
			},
		};
	},
});
