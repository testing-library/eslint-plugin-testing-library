import rule from '../../src/rules/await-async-act';
import { createRuleTester } from '../test-utils';

const ruleTester = createRuleTester();

ruleTester.run(rule.name, rule, {
	valid: [
		`
		import { act } from '@testing-library/react';

		test('updates state', async () => {
			await act(async () => update());
			await act(async function () { update(); });
		});
		`,
		`
		import { act as flush } from 'react';
		import { update } from './updates';

		test('accepts a callback reference', async () => {
			await flush(update);
		});
		`,
		`
		import { act } from 'react';
		function run(act) {
			act(() => update());
		}
		`,
		`
		import { render } from '@testing-library/react';
		import { act } from 'unrelated';

		test('uses a different act', () => {
			act(() => update());
			other.act(() => update());
		});
		`,
		`
		import { render as act } from '@testing-library/react';
		act(() => update());
		`,
		`
		import { act } from '@testing-library/svelte';
		act(() => update());
		`,
		`
		function act(callback) { callback(); }
		act(() => update());
		`,
		`
		import * as React from 'react';
		await React.act?.(async () => update());
		`,
		{
			settings: { 'testing-library/utils-module': 'off' },
			code: `
			import { act } from './test-utils';
			act(() => update());
			`,
		},
	],
	invalid: [
		{
			code: `
			import { act as flush } from 'react';
			await flush?.(() => update());
			flush?.(async () => update());
			`,
			errors: [
				{ messageId: 'asyncCallback', line: 3, column: 10 },
				{ messageId: 'awaitAct', line: 4, column: 4 },
			],
		},
		{
			code: `
			import { act } from '@testing-library/react';
			await work(act(async () => update()));
			`,
			errors: [{ messageId: 'awaitAct', line: 3, column: 15 }],
		},
		{
			code: `
			import { act } from '@testing-library/react';

			test('updates state', async () => {
				act(() => update());
				await act(() => update());
				act(async () => update());
			});
			`,
			errors: [
				{ messageId: 'awaitAsyncAct', line: 5, column: 5 },
				{ messageId: 'asyncCallback', line: 6, column: 11 },
				{ messageId: 'awaitAct', line: 7, column: 5 },
			],
		},
		{
			settings: { 'testing-library/utils-module': 'off' },
			code: `
			import { act as flush } from 'react';
			await flush(function () { update(); });
			`,
			errors: [{ messageId: 'asyncCallback', line: 3, column: 10 }],
		},
		{
			code: `
			import { act as flush } from '@testing-library/react';
			import { update } from './updates';
			flush(update);
			`,
			errors: [{ messageId: 'awaitAct', line: 4, column: 4 }],
		},
		{
			code: `
			import React from 'react';
			React.act(async () => update());
			`,
			errors: [{ messageId: 'awaitAct', line: 3, column: 4 }],
		},
		{
			code: `
			import * as rtl from '@testing-library/react';
			await rtl.act(() => update());
			`,
			errors: [{ messageId: 'asyncCallback', line: 3, column: 10 }],
		},
		{
			code: `
			import { act } from 'react-dom/test-utils';
			act(() => update());
			`,
			errors: [{ messageId: 'awaitAsyncAct', line: 3, column: 4 }],
		},
		{
			languageOptions: { globals: { require: 'readonly' } },
			code: `
			const { act: flush } = require('@testing-library/react');
			flush(() => update());
			`,
			errors: [{ messageId: 'awaitAsyncAct', line: 3, column: 4 }],
		},
		{
			settings: { 'testing-library/utils-module': 'test-utils' },
			code: `
			import { act as flush } from '../test-utils';
			flush(async () => update());
			`,
			errors: [{ messageId: 'awaitAct', line: 3, column: 4 }],
		},
	],
});
