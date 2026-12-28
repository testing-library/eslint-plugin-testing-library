import { AST_NODE_TYPES, ASTUtils } from '@typescript-eslint/utils';

import {
	isBlockStatement,
	isCallExpression,
	isExpressionStatement,
	isMemberExpression,
	isProperty,
	isVariableDeclaration,
} from '../node-utils';

import type { TSESLint, TSESTree } from '@typescript-eslint/utils';

/**
 * Whether `(` at the start of the node would continue the previous statement,
 * because that one doesn't end with a semicolon.
 */
const needsLeadingSemicolon = (
	sourceCode: Readonly<TSESLint.SourceCode>,
	node: TSESTree.Node
): boolean => {
	const statement = sourceCode
		.getAncestors(node)
		.findLast((ancestor) => isExpressionStatement(ancestor));

	if (
		statement?.range[0] !== node.range[0] ||
		!isBlockStatement(statement.parent)
	) {
		return false;
	}

	const siblings = statement.parent.body;
	const previous = siblings[siblings.indexOf(statement) - 1];

	return (
		(isExpressionStatement(previous) || isVariableDeclaration(previous)) &&
		sourceCode.getLastToken(previous)?.value !== ';'
	);
};

/**
 * Awaits an expression, keeping what surrounds it valid:
 * - `foo().bar` becomes `(await foo()).bar`
 * - `{ foo }` becomes `{ foo: await foo }`
 */
export const insertAwaitFix = (
	fixer: TSESLint.RuleFixer,
	sourceCode: Readonly<TSESLint.SourceCode>,
	node: TSESTree.CallExpression | TSESTree.Identifier
): TSESLint.RuleFix => {
	const { parent } = node;

	if (
		(isMemberExpression(parent) && parent.object === node) ||
		(isCallExpression(parent) && parent.callee === node) ||
		parent.type === AST_NODE_TYPES.TSNonNullExpression
	) {
		const semicolon = needsLeadingSemicolon(sourceCode, node) ? ';' : '';
		return fixer.replaceText(
			node,
			`${semicolon}(await ${sourceCode.getText(node)})`
		);
	}

	if (ASTUtils.isIdentifier(node) && isProperty(parent) && parent.shorthand) {
		return fixer.insertTextBefore(node, `${node.name}: await `);
	}

	return fixer.insertTextBefore(node, 'await ');
};
