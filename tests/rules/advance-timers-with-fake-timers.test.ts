import rule from '../../src/rules/advance-timers-with-fake-timers';
import { createRuleTester } from '../test-utils';

import type { MessageIds } from '../../src/rules/advance-timers-with-fake-timers';

const ruleTester = createRuleTester();
const userImport = "import userEvent from '@testing-library/user-event';";
const errorAt = (line: number, column: number) => ({
	messageId: 'missingAdvanceTimers' as MessageIds,
	line,
	column,
});

ruleTester.run(rule.name, rule, {
	valid: [
		`${userImport}
			test('real timers', () => {
				userEvent.setup();
				jest.useFakeTimers();
				jest.useRealTimers();
				userEvent.setup();
			});`,
		`${userImport}
			beforeEach(() => jest.useFakeTimers());
			test('override', () => {
				jest.useRealTimers();
				userEvent.setup();
			});`,
		`${userImport}
			describe('one suite', () => {
				beforeAll(() => jest.useFakeTimers());
				describe('nested', () => {
					beforeEach(() => jest.useRealTimers());
					it('uses real timers', () => userEvent.setup());
				});
			});
			describe('sibling', () => {
				it('uses real timers', () => userEvent.setup());
			});`,
		`${userImport}
			beforeEach(() => jest.useRealTimers());
			describe('nested', () => {
				beforeAll(() => jest.useFakeTimers());
				it('runs outer beforeEach last', () => userEvent.setup());
			});`,
		`${userImport}
			test('one', () => { jest.useFakeTimers(); });
			test('two', () => userEvent.setup());`,
		`${userImport}
			jest.useFakeTimers();
			userEvent.setup({advanceTimers: jest.advanceTimersByTime});
			userEvent.setup({advanceTimers});
			userEvent.setup({'advanceTimers': (ms) => jest.advanceTimersByTime(ms)});
			userEvent.setup({delay: null});
			userEvent.setup({delay: customDelay});
			userEvent.setup(options);
			userEvent.setup({...options});
			userEvent.setup({[key]: value});
			userEvent.click(button);`,
		`${userImport}
			jest.useFakeTimers({advanceTimers: true});
			userEvent.setup();
			jest.useFakeTimers({advanceTimers: 50});
			userEvent.setup();
			jest.useFakeTimers({doNotFake: ['setTimeout']});
			userEvent.setup();
			jest.useFakeTimers(config);
			userEvent.setup();`,
		`${userImport}
			if (condition) jest.useFakeTimers();
			userEvent.setup();
			jest.useFakeTimers();
			if (condition) jest.useRealTimers();
			userEvent.setup();`,
		`${userImport}
			if (useMocks) beforeEach(() => jest.useFakeTimers());
			test('conditional hook', () => userEvent.setup());`,
		`${userImport}
			if (useMocks) { beforeAll(() => jest.useFakeTimers()); }
			test('conditional hook block', () => userEvent.setup());`,
		`${userImport}
			beforeEach(() => userEvent.setup());
			beforeEach(() => {
				userEvent.setup();
				jest.useFakeTimers();
			});
			beforeAll(() => userEvent.setup());`,
		`${userImport}
			jest.useFakeTimers();
			describe('real clock', () => {
				jest.useRealTimers();
				test('inside suite', () => userEvent.setup());
			});`,
		{
			code: `import {userEvent} from 'something-off';
				import {render} from '@testing-library/react';
				beforeEach(() => jest.useFakeTimers());
				test('unrelated setup', () => userEvent.setup());`,
			settings: { 'testing-library/utils-module': 'off' },
		},
		`${userImport}
			import { vi } from 'vitest';
			vi.useFakeTimers();
			userEvent.setup();`,
		`${userImport}
			test('shadowed Jest', (jest) => {
				jest.useFakeTimers();
				userEvent.setup();
			});
			test('shadowed userEvent', (userEvent) => {
				jest.useFakeTimers();
				userEvent.setup();
			});`,
		`import userEvent from 'other-library';
			import {render} from '@testing-library/react';
			jest.useFakeTimers();
			userEvent.setup();`,
		`${userImport}
			beforeEach(() => jest.useFakeTimers());
			function helper() { return userEvent.setup(); }
			test('indirect', () => helper());`,
	],
	invalid: [
		{
			code: `${userImport}
				beforeAll(() => jest.useFakeTimers());
				beforeEach(() => {
					userEvent.setup();
				});`,
			errors: [errorAt(4, 6)],
		},
		{
			code: `${userImport}
				beforeEach(() => jest.useFakeTimers());
				beforeEach(() => {
					userEvent.setup();
				});
				beforeEach(() => jest.useRealTimers());`,
			errors: [errorAt(4, 6)],
		},
		{
			code: `${userImport}
				describe.only('parent', () => {
					beforeEach(() => jest.useFakeTimers());
					describe('nested', () => {
						beforeEach(() => {
							userEvent.setup();
						});
					});
				});`,
			errors: [errorAt(6, 8)],
		},
		{
			code: `${userImport}
				beforeAll(() => jest.useFakeTimers());
				beforeAll(() => {
					userEvent.setup();
				});
				beforeEach(() => jest.useRealTimers());`,
			errors: [errorAt(4, 6)],
		},
		{
			code: `${userImport}
				jest.useFakeTimers();
				const user = userEvent.setup();`,
			errors: [errorAt(3, 18)],
		},
		{
			code: `${userImport}
				beforeEach(() => { jest.useFakeTimers(); });
				test('click', async () => {
					const user = userEvent.setup();
					await user.click(button);
				});`,
			errors: [errorAt(4, 19)],
		},
		{
			code: `import { userEvent as events } from '@testing-library/user-event';
				import { jest as clock, test as check } from '@jest/globals';
				check('click', () => {
					clock.useFakeTimers({advanceTimers: false});
					events.setup({});
					events.setup({delay: 10});
					clock.useRealTimers();
					events.setup();
				});`,
			errors: [errorAt(5, 6), errorAt(6, 6)],
		},
		{
			code: `import events from '@testing-library/user-event';
				describe('parent', () => {
					describe('nested', () => {
						it('inherits the hook', () => {
							events.setup();
						});
					});
					beforeAll(() => jest.useFakeTimers());
				});`,
			errors: [errorAt(5, 8)],
		},
		{
			code: `${userImport}
				beforeEach(() => jest.useRealTimers());
				describe('nested', () => {
					it('local override', () => {
						userEvent.setup();
					});
					beforeEach(() => jest.useFakeTimers());
				});`,
			errors: [errorAt(5, 7)],
		},
		{
			code: `import { userEvent } from './test-utils';
				jest.useFakeTimers({doNotFake: ['performance']});
				userEvent.setup({document});`,
			settings: { 'testing-library/utils-module': 'test-utils' },
			errors: [errorAt(3, 5)],
		},
		{
			code: `import { userEvent } from '@testing-library/user-event';
				jest.useFakeTimers();
				test('inherits file timers', () => {
					userEvent.setup();
				});`,
			settings: { 'testing-library/utils-module': 'off' },
			errors: [errorAt(4, 6)],
		},
	],
});
