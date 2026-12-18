import { AST_NODE_TYPES, ASTUtils } from '@typescript-eslint/utils';

import { createTestingLibraryRule } from '../create-testing-library-rule';
import {
	getDeepestIdentifierNode,
	getPropertyIdentifierNode,
	getStatementCallExpression,
	isEmptyFunction,
	isExpressionStatement,
	isMemberExpression,
	isReturnStatement,
} from '../node-utils';
import { resolveToTestingLibraryFn } from '../utils';

import type { TSESTree } from '@typescript-eslint/utils';

const RULE_NAME = 'no-unnecessary-act';
export type MessageIds =
	| 'noUnnecessaryActBeforeRender'
	| 'noUnnecessaryActEmptyFunction'
	| 'noUnnecessaryActTestingLibraryUtil';
export type Options = [{ isStrict: boolean }];

export default createTestingLibraryRule<Options, MessageIds>({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description:
				'Disallow wrapping Testing Library utils or empty callbacks in `act`',
			recommendedConfig: {
				dom: false,
				angular: false,
				react: 'error',
				vue: false,
				svelte: false,
				marko: 'error',
			},
		},
		messages: {
			noUnnecessaryActBeforeRender:
				'Avoid wrapping setup in act before rendering the component',
			noUnnecessaryActTestingLibraryUtil:
				'Avoid wrapping Testing Library util calls in `act`',
			noUnnecessaryActEmptyFunction: 'Avoid wrapping empty function in `act`',
		},
		schema: [
			{
				type: 'object',
				properties: {
					isStrict: {
						type: 'boolean',
					},
				},
				additionalProperties: false,
			},
		],
	},
	defaultOptions: [
		{
			isStrict: true,
		},
	],

	create(context, [{ isStrict = true }], helpers) {
		const userEventInstanceNames = new Set<string>();

		const beforeRender = new WeakSet<TSESTree.CallExpression>();

		function markActsBeforeRender(block: TSESTree.BlockStatement) {
			const callback = block.parent;
			if (
				callback.type !== AST_NODE_TYPES.ArrowFunctionExpression &&
				callback.type !== AST_NODE_TYPES.FunctionExpression
			)
				return;
			const test = callback.parent;
			if (
				test?.type !== AST_NODE_TYPES.CallExpression ||
				!test.arguments.some((arg) => arg === callback)
			)
				return;
			const callee = test.callee;
			const name =
				isMemberExpression(callee) &&
				['only', 'skip'].includes(ASTUtils.getPropertyName(callee) ?? '')
					? callee.object
					: callee;
			if (!ASTUtils.isIdentifier(name) || !['test', 'it'].includes(name.name))
				return;

			// An earlier setup call (including another act) may itself mount the UI.
			// Only infer render order for a single setup act followed by a render.
			const [setup, mount] = block.body;
			if (!setup || !mount) return;
			const act = getStatementCallExpression(setup);
			const render = getStatementCallExpression(mount);
			if (!act || !render) return;
			const actName = getDeepestIdentifierNode(act);
			const renderName = getDeepestIdentifierNode(render);
			if (
				!actName ||
				!helpers.isActUtil(actName) ||
				!renderName ||
				!helpers.isRenderUtil(renderName)
			)
				return;

			// A setup hook may already have mounted a component before this test.
			const hasSetupHook = (statement: TSESTree.Statement) => {
				const call = getStatementCallExpression(statement);
				return (
					call &&
					ASTUtils.isIdentifier(call.callee) &&
					['beforeEach', 'beforeAll'].includes(call.callee.name)
				);
			};
			for (
				let ancestor: TSESTree.Node | undefined = test.parent;
				ancestor;
				ancestor = ancestor.parent
			) {
				if (
					(ancestor.type === AST_NODE_TYPES.BlockStatement ||
						ancestor.type === AST_NODE_TYPES.Program) &&
					ancestor.body.some(hasSetupHook)
				)
					return;
			}

			beforeRender.add(act);
		}

		function getStatementIdentifier(statement: TSESTree.Statement) {
			const callExpression = getStatementCallExpression(statement);

			if (
				!callExpression &&
				!isExpressionStatement(statement) &&
				!isReturnStatement(statement)
			) {
				return null;
			}

			if (callExpression) {
				return getDeepestIdentifierNode(callExpression);
			}

			if (
				isExpressionStatement(statement) &&
				ASTUtils.isAwaitExpression(statement.expression)
			) {
				return getPropertyIdentifierNode(statement.expression.argument);
			}

			if (isReturnStatement(statement) && statement.argument) {
				return getPropertyIdentifierNode(statement.argument);
			}

			return null;
		}

		function hasUserEventInstanceName(identifier: TSESTree.Identifier) {
			if (!isMemberExpression(identifier.parent)) {
				return false;
			}

			const propertyIdentifier = getPropertyIdentifierNode(identifier.parent);
			return userEventInstanceNames.has(propertyIdentifier?.name ?? '');
		}

		function hasStatementReference(
			statements: TSESTree.Statement[],
			predicate: (identifier: TSESTree.Identifier) => boolean
		): boolean {
			return statements.some((statement) => {
				const identifier = getStatementIdentifier(statement);

				if (!identifier) {
					return false;
				}

				return predicate(identifier);
			});
		}

		/**
		 * Determines whether some call is non Testing Library related for a given list of statements.
		 */
		function hasSomeNonTestingLibraryCall(
			statements: TSESTree.Statement[]
		): boolean {
			return hasStatementReference(
				statements,
				(identifier) =>
					!helpers.isTestingLibraryUtil(identifier) &&
					!hasUserEventInstanceName(identifier)
			);
		}

		function hasTestingLibraryCall(statements: TSESTree.Statement[]) {
			return hasStatementReference(
				statements,
				(identifier) =>
					helpers.isTestingLibraryUtil(identifier) ||
					hasUserEventInstanceName(identifier)
			);
		}

		function checkNoUnnecessaryActFromBlockStatement(
			blockStatementNode: TSESTree.BlockStatement
		) {
			const functionNode = blockStatementNode.parent as
				| TSESTree.ArrowFunctionExpression
				| TSESTree.FunctionExpression
				| undefined;
			const callExpressionNode = functionNode?.parent as
				TSESTree.CallExpression | undefined;

			if (!callExpressionNode || !functionNode) {
				return;
			}

			const identifierNode = getDeepestIdentifierNode(callExpressionNode);
			if (!identifierNode) {
				return;
			}

			if (!helpers.isActUtil(identifierNode)) {
				return;
			}

			if (isEmptyFunction(functionNode)) {
				beforeRender.delete(callExpressionNode);
				context.report({
					node: identifierNode,
					messageId: 'noUnnecessaryActEmptyFunction',
				});
				return;
			}

			const shouldBeReported = isStrict
				? hasTestingLibraryCall(blockStatementNode.body)
				: !hasSomeNonTestingLibraryCall(blockStatementNode.body);

			if (shouldBeReported) {
				beforeRender.delete(callExpressionNode);
				context.report({
					node: identifierNode,
					messageId: 'noUnnecessaryActTestingLibraryUtil',
				});
			}
		}

		function checkNoUnnecessaryActFromImplicitReturn(
			node: TSESTree.CallExpression
		) {
			const nodeIdentifier = getDeepestIdentifierNode(node);

			if (!nodeIdentifier) {
				return;
			}

			const parentCallExpression = node.parent?.parent as
				TSESTree.CallExpression | undefined;

			if (!parentCallExpression) {
				return;
			}

			const identifierNode = getDeepestIdentifierNode(parentCallExpression);
			if (!identifierNode) {
				return;
			}

			if (!helpers.isActUtil(identifierNode)) {
				return;
			}

			if (!helpers.isTestingLibraryUtil(nodeIdentifier)) {
				return;
			}

			beforeRender.delete(parentCallExpression);
			context.report({
				node: identifierNode,
				messageId: 'noUnnecessaryActTestingLibraryUtil',
			});
		}

		function registerUserEventInstance(
			node: TSESTree.CallExpression & { parent: TSESTree.VariableDeclarator }
		) {
			const propertyIdentifier = getPropertyIdentifierNode(node);
			const deepestIdentifier = getDeepestIdentifierNode(node);
			const testingLibraryFn = resolveToTestingLibraryFn(node, context);

			if (
				propertyIdentifier?.name === testingLibraryFn?.local &&
				deepestIdentifier?.name === 'setup' &&
				ASTUtils.isIdentifier(node.parent?.id)
			) {
				userEventInstanceNames.add(node.parent.id.name);
			}
		}

		return {
			'CallExpression > :matches(ArrowFunctionExpression, FunctionExpression) > BlockStatement':
				markActsBeforeRender,
			'CallExpression:exit'(node) {
				if (beforeRender.has(node)) {
					context.report({
						node: node.callee,
						messageId: 'noUnnecessaryActBeforeRender',
					});
				}
			},
			'VariableDeclarator > CallExpression': registerUserEventInstance,
			'CallExpression > ArrowFunctionExpression > BlockStatement':
				checkNoUnnecessaryActFromBlockStatement,
			'CallExpression > FunctionExpression > BlockStatement':
				checkNoUnnecessaryActFromBlockStatement,
			'CallExpression > ArrowFunctionExpression > CallExpression':
				checkNoUnnecessaryActFromImplicitReturn,
		};
	},
});
