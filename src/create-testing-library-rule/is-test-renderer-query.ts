import { DefinitionType } from '@typescript-eslint/scope-manager';
import { AST_NODE_TYPES, ASTUtils } from '@typescript-eslint/utils';

import {
	isCallExpression,
	isMemberExpression,
	isProperty,
} from '../node-utils';
import {
	getStringValue,
	isIdentifier,
	isStringNode,
} from '../node-utils/accessors';

import type { TSESLint, TSESTree } from '@typescript-eslint/utils';

const rendererLookup = /^find(All)?By(Props|Type)$/;
const nativeQuery =
	/^(get|query|find)(All)?By(Text|LabelText|HintText|A11yHint|AccessibilityHint|Role|DisplayValue|PlaceholderText|TestId)$/;
const unsafeNativeQuery = /^UNSAFE_(get|query)(All)?By(Type|Props)$/;

type Value =
	| 'rendererModule'
	| 'create'
	| 'renderer'
	| 'nativeModule'
	| 'bindQueries'
	| 'queries'
	| 'getInstance'
	| 'getInstances'
	| 'findInstance'
	| 'findInstances'
	| 'instance'
	| 'instances'
	| 'pendingInstance'
	| 'pendingInstances';

function moduleValue(name: string): Value | undefined {
	if (name === 'react-test-renderer') return 'rendererModule';
	if (name === '@testing-library/react-native') return 'nativeModule';
}

function memberValue(
	object: Value | undefined,
	name: string | null
): Value | undefined {
	if (!name) return;
	switch (object) {
		case 'rendererModule':
			if (name === 'create') return 'create';
			break;
		case 'renderer':
			if (name === 'root') return 'instance';
			break;
		case 'nativeModule':
			if (name === 'screen') return 'queries';
			if (['render', 'within', 'getQueriesForElement'].includes(name))
				return 'bindQueries';
			break;
		case 'queries':
			if (['root', 'UNSAFE_root', 'container'].includes(name))
				return 'instance';
			if (nativeQuery.test(name) || unsafeNativeQuery.test(name)) {
				if (name.startsWith('find'))
					return name.startsWith('findAll') ? 'findInstances' : 'findInstance';
				return name.includes('AllBy') ? 'getInstances' : 'getInstance';
			}
			break;
		case 'instance':
			if (name === 'parent') return 'instance';
			if (rendererLookup.test(name) || name === 'find' || name === 'findAll') {
				return name.startsWith('findAll') ? 'getInstances' : 'getInstance';
			}
			break;
		case 'instances':
			if (/^(0|[1-9]\d*)$/.test(name)) return 'instance';
			break;
	}
}

const callResults: Partial<Record<Value, Value>> = {
	create: 'renderer',
	bindQueries: 'queries',
	getInstance: 'instance',
	getInstances: 'instances',
	findInstance: 'pendingInstance',
	findInstances: 'pendingInstances',
};

export function isTestRendererQuery(
	node: TSESTree.Identifier,
	sourceCode: Readonly<TSESLint.SourceCode>
): boolean {
	const member = node.parent;
	if (
		!rendererLookup.test(node.name) ||
		!isMemberExpression(member) ||
		member.computed ||
		member.property !== node
	) {
		return false;
	}

	// Only suppress a lookup when its receiver resolves to an instance. The same
	// method names can be legitimate custom async queries in the very same file.
	const seen = new Set<TSESTree.Node>();
	function valueOf(expr: TSESTree.Node): Value | undefined {
		if (seen.has(expr)) return;
		seen.add(expr);
		if (isMemberExpression(expr)) {
			return memberValue(valueOf(expr.object), ASTUtils.getPropertyName(expr));
		}
		if (isCallExpression(expr)) {
			const [source] = expr.arguments;
			if (
				isIdentifier(expr.callee, 'require') &&
				source &&
				isStringNode(source) &&
				!ASTUtils.findVariable(sourceCode.getScope(expr), expr.callee)?.defs
					.length
			) {
				return moduleValue(getStringValue(source));
			}
			const callee = valueOf(expr.callee);
			return callee && callResults[callee];
		}
		if (ASTUtils.isAwaitExpression(expr)) {
			const result = valueOf(expr.argument);
			if (result === 'pendingInstance') return 'instance';
			if (result === 'pendingInstances') return 'instances';
			return result;
		}
		if (
			expr.type === AST_NODE_TYPES.ChainExpression ||
			expr.type === AST_NODE_TYPES.TSNonNullExpression ||
			expr.type === AST_NODE_TYPES.TSAsExpression ||
			expr.type === AST_NODE_TYPES.TSSatisfiesExpression
		) {
			return valueOf(expr.expression);
		}
		if (!ASTUtils.isIdentifier(expr)) return;

		const variable = ASTUtils.findVariable(sourceCode.getScope(expr), expr);
		const def = variable?.defs[0];
		if (!def || variable?.defs.length !== 1) return;
		if (
			def.type === DefinitionType.ImportBinding &&
			def.parent.type === AST_NODE_TYPES.ImportDeclaration
		) {
			if (def.parent.importKind === 'type') return;
			const module = moduleValue(def.parent.source.value);
			if (def.node.type !== AST_NODE_TYPES.ImportSpecifier) return module;
			if (def.node.importKind === 'type') return;
			return memberValue(
				module,
				ASTUtils.isIdentifier(def.node.imported)
					? def.node.imported.name
					: def.node.imported.value
			);
		}
		if (
			def.type !== DefinitionType.Variable ||
			!def.node.init ||
			variable.references.some((ref) => ref.isWrite() && !ref.init)
		) {
			return;
		}
		if (def.node.id === def.name) return valueOf(def.node.init);
		const prop = def.name.parent;
		if (isProperty(prop) && prop.parent === def.node.id)
			return memberValue(
				valueOf(def.node.init),
				ASTUtils.getPropertyName(prop)
			);
	}
	return valueOf(member.object) === 'instance';
}
