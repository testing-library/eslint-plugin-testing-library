import { ASTUtils } from '@typescript-eslint/utils';

import { createTestingLibraryRule } from '../create-testing-library-rule';
import {
	isMemberExpression,
	isObjectExpression,
	isProperty,
} from '../node-utils';
import { isStringNode } from '../node-utils/accessors';

export default createTestingLibraryRule<[], 'noEmptyText'>({
	name: 'no-empty-text',
	meta: {
		type: 'suggestion',
		docs: {
			description: 'Disallow empty text matchers paired with a CSS selector',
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
			noEmptyText:
				'Use a query that describes the element by its role, name or text instead of matching empty text with a CSS selector.',
		},
		schema: [],
	},
	defaultOptions: [],
	create(context, _, helpers) {
		return {
			CallExpression({ callee, arguments: args }) {
				const query =
					isMemberExpression(callee) && !callee.computed
						? callee.property
						: callee;
				if (
					!ASTUtils.isIdentifier(query) ||
					!helpers.isQuery(query) ||
					!/By(?:Label)?Text$/.test(query.name)
				) {
					return;
				}

				// Bound queries take the matcher first. Standalone DOM queries take a container first.
				const matcherIndex = isObjectExpression(args[1]) ? 0 : 1;
				const matcher = args[matcherIndex];
				const options = args[matcherIndex + 1];

				if (
					matcher &&
					isStringNode(matcher, '') &&
					isObjectExpression(options) &&
					options.properties.some(
						(property) =>
							isProperty(property) &&
							ASTUtils.getPropertyName(property) === 'selector'
					)
				) {
					context.report({ node: matcher, messageId: 'noEmptyText' });
				}
			},
		};
	},
});
