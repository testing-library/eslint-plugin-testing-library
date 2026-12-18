import { AST_NODE_TYPES, ASTUtils } from '@typescript-eslint/utils';

import { createTestingLibraryRule } from '../create-testing-library-rule';
import {
	getDeepestIdentifierNode,
	getFunctionName,
	getInnermostReturningFunction,
	isMemberExpression,
	isObjectPattern,
	isProperty,
} from '../node-utils';
import { getDeclaredVariables } from '../utils';

import type { TSESTree } from '@typescript-eslint/utils';

const RULE_NAME = 'no-container';
export type MessageIds = 'noContainer';
type Options = [];

export default createTestingLibraryRule<Options, MessageIds>({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description: 'Disallow the use of `container` properties and methods',
			recommendedConfig: {
				dom: false,
				angular: 'error',
				react: 'error',
				vue: 'error',
				svelte: 'error',
				marko: 'error',
			},
		},
		messages: {
			noContainer:
				'Avoid using container properties and methods. Prefer using the methods from Testing Library, such as "getByRole()"',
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

		function reportPropertyAccess(container: TSESTree.Node) {
			const { parent } = container;
			if (isMemberExpression(parent) && parent.object === container) {
				context.report({
					node: isMemberExpression(container) ? container.property : parent,
					messageId: 'noContainer',
				});
			} else if (
				parent?.type === AST_NODE_TYPES.VariableDeclarator &&
				parent.init === container &&
				isObjectPattern(parent.id)
			) {
				reportDestructuring(parent.id);
			}
		}

		function reportDestructuring(pattern: TSESTree.ObjectPattern) {
			for (const property of pattern.properties) {
				context.report({ node: property, messageId: 'noContainer' });
			}
		}

		function checkRenderResult(result: TSESTree.Node) {
			const member = result.parent;
			if (
				isMemberExpression(member) &&
				member.object === result &&
				ASTUtils.getPropertyName(member) === 'container'
			) {
				reportPropertyAccess(member);
			}
		}

		return {
			CallExpression(node) {
				const callExpressionIdentifier = getDeepestIdentifierNode(node);

				if (!callExpressionIdentifier) {
					return;
				}

				if (helpers.isRenderUtil(callExpressionIdentifier)) {
					detectRenderWrapper(callExpressionIdentifier);
					checkRenderResult(node);
				}
			},

			VariableDeclarator(node) {
				if (!node.init) {
					return;
				}
				const initIdentifierNode = getDeepestIdentifierNode(node.init);

				if (!initIdentifierNode) {
					return;
				}

				const isRenderWrapperVariableDeclarator = renderWrapperNames.includes(
					initIdentifierNode.name
				);

				if (
					!helpers.isRenderVariableDeclarator(node) &&
					!isRenderWrapperVariableDeclarator
				) {
					return;
				}

				const isRenderResultBinding = ASTUtils.isIdentifier(node.id);
				let binding = node.id;
				if (isObjectPattern(node.id)) {
					const property = node.id.properties.find(
						(prop) =>
							isProperty(prop) && ASTUtils.getPropertyName(prop) === 'container'
					);
					if (!property || !isProperty(property)) return;
					if (isObjectPattern(property.value)) {
						reportDestructuring(property.value);
						return;
					}
					if (!ASTUtils.isIdentifier(property.value)) return;
					binding = property.value;
				}

				if (!ASTUtils.isIdentifier(binding)) return;
				const variable = getDeclaredVariables(context, node).find((declared) =>
					declared.identifiers.some((id) => id === binding)
				);
				// After a reassignment the binding may refer to another object.
				if (
					!variable ||
					variable.references.some((ref) => ref.isWrite() && !ref.init)
				) {
					return;
				}
				for (const reference of variable.references) {
					if (!reference.isRead()) continue;
					const { identifier } = reference;
					if (isRenderResultBinding) {
						checkRenderResult(identifier);
					} else {
						reportPropertyAccess(identifier);
					}
				}
			},
		};
	},
});
