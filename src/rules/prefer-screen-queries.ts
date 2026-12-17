import { DefinitionType } from '@typescript-eslint/scope-manager';
import { AST_NODE_TYPES, ASTUtils } from '@typescript-eslint/utils';

import { createTestingLibraryRule } from '../create-testing-library-rule';
import {
	findClosestFunctionExpressionNode,
	getDeepestIdentifierNode,
	getFunctionName,
	getInnermostReturningFunction,
	isCallExpression,
	isMemberExpression,
	isObjectExpression,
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

		function getAssignedValue(value: TSESTree.Node) {
			if (!ASTUtils.isIdentifier(value)) return value;
			const definition = getLocalDefinition(value)?.node;
			if (
				ASTUtils.isVariableDeclarator(definition) &&
				ASTUtils.isIdentifier(definition.id)
			) {
				return definition.init;
			}
			return null;
		}

		function getReturnedProperty(result: TSESTree.Node | null, key: string) {
			if (!isObjectExpression(result)) return;
			// Later properties win. An unknown computed key can override an earlier spread.
			for (const property of [...result.properties].reverse()) {
				if (!isProperty(property)) return property;
				const name = ASTUtils.getPropertyName(property);
				if (name === null) return;
				if (name === key) return property;
			}
		}

		function getHelperReturns(init: TSESTree.Expression | null) {
			const call = ASTUtils.isAwaitExpression(init) ? init.argument : init;
			if (!isCallExpression(call) || !ASTUtils.isIdentifier(call.callee)) {
				return;
			}
			const declaration = getLocalDefinition(call.callee)?.node;
			const helper = ASTUtils.isVariableDeclarator(declaration)
				? declaration.init
				: declaration;
			if (
				!helper ||
				!ASTUtils.isFunction(helper) ||
				(helper.async && !ASTUtils.isAwaitExpression(init)) ||
				helper.generator
			) {
				return;
			}
			return helper.expression ? [helper.body] : helperReturns.get(helper);
		}

		function shouldReportDestructuredQuery(query: TSESTree.Identifier) {
			const definition = getLocalDefinition(query);
			if (!definition || !ASTUtils.isVariableDeclarator(definition.node)) {
				return true;
			}
			const { id, init } = definition.node;
			const parent = definition.name.parent;
			const binding =
				parent.type === AST_NODE_TYPES.AssignmentPattern
					? parent.parent
					: parent;
			const call = ASTUtils.isAwaitExpression(init) ? init.argument : init;
			if (
				!isProperty(binding) ||
				binding.parent !== id ||
				!isCallExpression(call) ||
				!ASTUtils.isIdentifier(call.callee)
			) {
				return true;
			}
			if (isScopedCall(call)) return false;

			const key = ASTUtils.getPropertyName(binding);
			const results = getHelperReturns(init);
			if (
				key === null ||
				!results?.some(
					(result) =>
						isObjectExpression(result) &&
						result.properties.some(
							(property) => property.type === AST_NODE_TYPES.SpreadElement
						)
				)
			) {
				// Preserve the existing reporting for calls that do not return an object spread.
				return (
					isReportableRender(call.callee) || ASTUtils.isAwaitExpression(init)
				);
			}
			return results.every((result) => {
				const property = getReturnedProperty(result, key);
				if (!property || isProperty(property)) return false;
				const spread = getAssignedValue(property.argument);
				if (
					!isCallExpression(spread) ||
					(!ASTUtils.isIdentifier(spread.callee) &&
						!isMemberExpression(spread.callee))
				)
					return false;
				const callee = getDeepestIdentifierNode(spread.callee);
				return (
					!!callee &&
					helpers.isRenderUtil(callee) &&
					!usesContainerOrBaseElement(spread)
				);
			});
		}

		const destructuredQueries: TSESTree.Identifier[] = [];
		const helperReturns = new Map<
			TSESTree.Node,
			(TSESTree.Expression | null)[]
		>();
		function isIdentifierAllowed(name: string) {
			return ['screen', ...withinDeclaredVariables].includes(name);
		}

		// use an array as within might be used more than once in a test
		const withinDeclaredVariables: string[] = [];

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
				if (ASTUtils.isIdentifier(node.id) && isScopedCall(node.init)) {
					withinDeclaredVariables.push(node.id.name);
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
					destructuredQueries.push(identifierNode);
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
					!isIdentifierAllowed(memberExpressionNode.object.name) &&
					!isIdentifierAllowed(testingLibraryFn?.original ?? '')
				) {
					reportInvalidUsage(identifierNode);
				}
			},
			'Program:exit'() {
				// A function declaration can appear after the test that calls it.
				for (const query of destructuredQueries) {
					if (shouldReportDestructuredQuery(query)) reportInvalidUsage(query);
				}
			},
		};
	},
});
