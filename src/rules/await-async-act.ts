import { ASTUtils } from '@typescript-eslint/utils';

import { createTestingLibraryRule } from '../create-testing-library-rule';
import {
	isArrowFunctionExpression,
	isCallExpression,
	isChainExpression,
	isFunctionExpression,
} from '../node-utils';
import { getScope } from '../utils';

import type { TSESTree } from '@typescript-eslint/utils';

const RULE_NAME = 'await-async-act';
export type MessageIds = 'awaitAct' | 'asyncCallback' | 'awaitAsyncAct';
type Options = [];

const { ReferenceTracker } = ASTUtils;
const act = { [ReferenceTracker.CALL]: true };
const actModule = { [ReferenceTracker.ESM]: true, act } as const;

export default createTestingLibraryRule<Options, MessageIds>({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description:
				'Require `await` and an async callback when using React’s `act`',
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
			awaitAct: 'Await the call to `act`.',
			asyncCallback: 'Pass an async callback to `act`.',
			awaitAsyncAct: 'Await the call to `act` and pass an async callback.',
		},
		schema: [],
	},
	defaultOptions: [],
	// React can be the only import, even with aggressive reporting disabled.
	detectionOptions: { skipRuleReportingCheck: true },

	create(context, _, helpers) {
		return {
			'Program:exit'(program: TSESTree.Program) {
				const tracker = new ReferenceTracker(getScope(context, program));
				const customModule = helpers.getCustomModuleImportName();
				const modules = {
					'@testing-library/react': actModule,
					'react-dom/test-utils': actModule,
					react: { ...actModule, default: { act } },
					...(customModule && { [customModule]: actModule }),
				};

				for (const { node } of [
					...tracker.iterateEsmReferences(modules),
					...tracker.iterateCjsReferences(modules),
				]) {
					if (!isCallExpression(node)) {
						continue;
					}

					const parent = isChainExpression(node.parent)
						? node.parent.parent
						: node.parent;
					const awaited = ASTUtils.isAwaitExpression(parent);
					const [callback] = node.arguments;
					const syncCallback =
						(isArrowFunctionExpression(callback) ||
							isFunctionExpression(callback)) &&
						!callback.async;

					if (!awaited || syncCallback) {
						context.report({
							node: node.callee,
							messageId: awaited
								? 'asyncCallback'
								: syncCallback
									? 'awaitAsyncAct'
									: 'awaitAct',
						});
					}
				}
			},
		};
	},
});
