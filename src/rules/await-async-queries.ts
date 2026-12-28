import { ASTUtils } from '@typescript-eslint/utils';

import { createTestingLibraryRule } from '../create-testing-library-rule';
import {
	findClosestCallExpressionNode,
	findClosestFunctionExpressionNode,
	getDeepestIdentifierNode,
	getFunctionName,
	getInnermostReturningFunction,
	getVariableReferences,
	isPromiseHandled,
} from '../node-utils';
import { getSourceCode } from '../utils';
import { addAsyncToFunctionFix } from '../utils/add-async-to-function-fix';
import { insertAwaitFix } from '../utils/insert-await-fix';

import type { TSESTree } from '@typescript-eslint/utils';

const RULE_NAME = 'await-async-queries';
export type MessageIds = 'asyncQueryWrapper' | 'awaitAsyncQuery';
type Options = [];

export default createTestingLibraryRule<Options, MessageIds>({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description: 'Enforce promises from async queries to be handled',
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
			awaitAsyncQuery:
				'promise returned from `{{ name }}` query must be handled',
			asyncQueryWrapper:
				'promise returned from `{{ name }}` wrapper over async query must be handled',
		},
		fixable: 'code',
		schema: [],
	},
	defaultOptions: [],

	create(context, _, helpers) {
		const sourceCode = getSourceCode(context);
		const functionWrappersNames: string[] = [];

		function detectAsyncQueryWrapper(node: TSESTree.Identifier) {
			const innerFunction = getInnermostReturningFunction(context, node);
			if (innerFunction) {
				functionWrappersNames.push(getFunctionName(innerFunction));
			}
		}

		return {
			CallExpression(node) {
				const identifierNode = getDeepestIdentifierNode(node);

				if (!identifierNode) {
					return;
				}

				if (helpers.isAsyncQuery(identifierNode)) {
					// detect async query used within wrapper function for later analysis
					detectAsyncQueryWrapper(identifierNode);

					const closestCallExpressionNode = findClosestCallExpressionNode(
						node,
						true
					);

					if (!closestCallExpressionNode?.parent) {
						return;
					}

					const references = getVariableReferences(
						context,
						closestCallExpressionNode.parent
					);

					// check direct usage of async query:
					// const element = await findByRole('button')
					if (references.length === 0) {
						if (!isPromiseHandled(identifierNode)) {
							context.report({
								node: identifierNode,
								messageId: 'awaitAsyncQuery',
								data: { name: identifierNode.name },
								fix: (fixer) => insertAwaitFix(fixer, sourceCode, node),
							});
							return;
						}
					}

					// check references usages of async query:
					//  const promise = findByRole('button')
					//  const element = await promise
					const unhandledUsages = references
						.map((reference) => reference.identifier)
						.filter(ASTUtils.isIdentifier)
						.filter((usage) => !isPromiseHandled(usage));

					if (unhandledUsages.length > 0) {
						// The usages can't be awaited if the variable holds something else:
						//  const [element] = findAllByRole('button')
						//  let element = findByRole('button'); element = null
						const shouldAwaitDeclaration =
							(ASTUtils.isVariableDeclarator(
								closestCallExpressionNode.parent
							) &&
								!ASTUtils.isIdentifier(closestCallExpressionNode.parent.id)) ||
							references.some((reference) => reference.isWrite());

						context.report({
							node: identifierNode,
							messageId: 'awaitAsyncQuery',
							data: { name: identifierNode.name },
							fix: (fixer) =>
								shouldAwaitDeclaration
									? insertAwaitFix(fixer, sourceCode, node)
									: unhandledUsages.map((usage) =>
											insertAwaitFix(fixer, sourceCode, usage)
										),
						});
					}
				} else if (
					functionWrappersNames.includes(identifierNode.name) &&
					!isPromiseHandled(identifierNode)
				) {
					// check async queries used within a wrapper previously detected
					context.report({
						node: identifierNode,
						messageId: 'asyncQueryWrapper',
						data: { name: identifierNode.name },
						fix: (fixer) => {
							const functionExpression =
								findClosestFunctionExpressionNode(node);

							if (!functionExpression) return null;

							return addAsyncToFunctionFix(
								fixer,
								insertAwaitFix(fixer, sourceCode, node),
								functionExpression
							);
						},
					});
				}
			},
		};
	},
});
