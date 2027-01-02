import rule from '../../src/rules/await-async-events';
import { USER_EVENT_METHODS } from '../../src/utils';
import { createRuleTester } from '../test-utils';

import type { Options } from '../../src/rules/await-async-events';

const ruleTester = createRuleTester();

const FIRE_EVENT_ASYNC_FUNCTIONS = [
	'click',
	'change',
	'focus',
	'blur',
	'keyDown',
] as const;
const USER_EVENT_ASYNC_FUNCTIONS = USER_EVENT_METHODS;
const FIRE_EVENT_ASYNC_FRAMEWORKS = [
	'@testing-library/vue',
	'@marko/testing-library',
] as const;
const USER_EVENT_ASYNC_FRAMEWORKS = ['@testing-library/user-event'] as const;

ruleTester.run(rule.name, rule, {
	valid: [
		...FIRE_EVENT_ASYNC_FRAMEWORKS.flatMap((testingFramework) => [
			...FIRE_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import { fireEvent } from '${testingFramework}'
        test('event method not called is valid', () => {
          fireEvent.${eventMethod}
        })
        `,
				options: [{ eventModule: 'fireEvent' }] as const,
			})),
			...FIRE_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import { fireEvent } from '${testingFramework}'
        test('await promise from event method is valid', async () => {
          await fireEvent.${eventMethod}(getByLabelText('username'))
        })
        `,
				options: [{ eventModule: 'fireEvent' }] as const,
			})),
			...FIRE_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import { fireEvent } from '${testingFramework}'
        test('await several promises from event methods is valid', async () => {
          await fireEvent.${eventMethod}(getByLabelText('username'))
          await fireEvent.${eventMethod}(getByLabelText('username'))
        })
        `,
				options: [{ eventModule: 'fireEvent' }] as const,
			})),
			...FIRE_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import { fireEvent } from '${testingFramework}'
        test('await promise kept in a var from event method is valid', async () => {
          const promise = fireEvent.${eventMethod}(getByLabelText('username'))
          await promise
        })
        `,
				options: [{ eventModule: 'fireEvent' }] as const,
			})),
			...FIRE_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import { fireEvent } from '${testingFramework}'
        test('chain then method to promise from event method is valid', async (done) => {
          fireEvent.${eventMethod}(getByLabelText('username'))
            .then(() => { done() })
        })
        `,
				options: [{ eventModule: 'fireEvent' }] as const,
			})),
			...FIRE_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import { fireEvent } from '${testingFramework}'
        test('chain then method to several promises from event methods is valid', async (done) => {
          fireEvent.${eventMethod}(getByLabelText('username')).then(() => {
            fireEvent.${eventMethod}(getByLabelText('username')).then(() => { done() })
          })
        })
        `,
				options: [{ eventModule: 'fireEvent' }] as const,
			})),
			...FIRE_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import { fireEvent } from '${testingFramework}'
        test('chain catch method to promise from event method is valid', async (done) => {
          fireEvent.${eventMethod}(getByLabelText('username'))
            .catch((error) => { done() })
        })
        `,
				options: [{ eventModule: 'fireEvent' }] as const,
			})),
			...FIRE_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
				import { fireEvent } from '${testingFramework}'
				test('chain finally method to promise from event method is valid', async (done) => {
					fireEvent.${eventMethod}(getByLabelText('username'))
					.finally(() => { done() })
				})
				`,
				options: [{ eventModule: 'fireEvent' }] as const,
			})),
			{
				code: `
        import { fireEvent } from '${testingFramework}'
        test('event methods wrapped with Promise.all are valid', async () => {
          await Promise.all([
            fireEvent.${FIRE_EVENT_ASYNC_FUNCTIONS[0]}(getByText('Click me')),
            fireEvent.${FIRE_EVENT_ASYNC_FUNCTIONS[1]}(getByText('Click me')),
          ])
        })
        `,
				options: [{ eventModule: 'fireEvent' }] as const,
			},
			...FIRE_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import { fireEvent } from '${testingFramework}'
        test('return promise from event methods is valid', () => {
          function triggerEvent() {
            doSomething()
            return fireEvent.${eventMethod}(getByLabelText('username'))
          }
        })
        `,
				options: [{ eventModule: 'fireEvent' }] as const,
			})),
			...FIRE_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import { fireEvent } from '${testingFramework}'
        test('await promise returned from function wrapping event method is valid', () => {
          function triggerEvent() {
            doSomething()
            return fireEvent.${eventMethod}(getByLabelText('username'))
          }

          await triggerEvent()
        })
        `,
				options: [{ eventModule: 'fireEvent' }] as const,
			})),
			...FIRE_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import { fireEvent } from '${testingFramework}'
        test('await promise assigned to a variable from function wrapping event method is valid', () => {
          function triggerEvent() {
            doSomething()
            return fireEvent.${eventMethod}(getByLabelText('username'))
          }

          const result = await triggerEvent()
          expect(result).toBe(undefined)
        })
        `,
				options: [{ eventModule: 'fireEvent' }] as const,
			})),
			...FIRE_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				settings: {
					'testing-library/utils-module': 'test-utils',
				},
				code: `
        import { fireEvent } from 'somewhere-else' // not using ${testingFramework}
        test('unhandled promise from event not related to TL is valid', async () => {
          fireEvent.${eventMethod}(getByLabelText('username'))
        })
        `,
				options: [{ eventModule: 'fireEvent' }] as const,
			})),
			...FIRE_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				settings: {
					'testing-library/utils-module': 'test-utils',
				},
				code: `
        import { fireEvent } from 'test-utils' // implicitly using ${testingFramework}
        test('await promise from event method imported from custom module is valid', async () => {
          await fireEvent.${eventMethod}(getByLabelText('username'))
        })
        `,
				options: [{ eventModule: 'fireEvent' }] as const,
			})),
			{
				// edge case for coverage:
				// valid use case without call expression
				// so there is no innermost function scope found
				code: `
        import { fireEvent } from 'test-utils' // implicitly using ${testingFramework}
        test('edge case for innermost function without call expression', async () => {
          function triggerEvent() {
              doSomething()
              return fireEvent.focus(getByLabelText('username'))
            }

          const reassignedFunction = triggerEvent
        })
        `,
				options: [{ eventModule: 'fireEvent' }] as const,
			},

			...FIRE_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import { fireEvent } from '${testingFramework}'
        test('jest async matchers are valid', async () => {
          expect(fireEvent.${eventMethod}(getByLabelText('username'))).rejects.toBe("foo")
          expect(fireEvent.${eventMethod}(getByLabelText('username'))).resolves.toBe("foo")
        })
        `,
				options: [{ eventModule: 'fireEvent' }] as const,
			})),

			...FIRE_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import { fireEvent } from '${testingFramework}'
        test('jest-extended async matchers are valid', async () => {
          expect(fireEvent.${eventMethod}(getByLabelText('username'))).toReject()
          expect(fireEvent.${eventMethod}(getByLabelText('username'))).toResolve()
        })
        `,
				options: [{ eventModule: 'fireEvent' }] as const,
			})),

			...FIRE_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import { fireEvent } from '${testingFramework}'
        test('jasmine async matchers are valid', async () => {
          expectAsync(fireEvent.${eventMethod}(getByLabelText('username'))).toBeRejected()
          expectAsync(fireEvent.${eventMethod}(getByLabelText('username'))).toBeRejectedWith("foo")
          expectAsync(fireEvent.${eventMethod}(getByLabelText('username'))).toBeRejectedWithError("foo")
          expectAsync(fireEvent.${eventMethod}(getByLabelText('username'))).toBePending()
          expectAsync(fireEvent.${eventMethod}(getByLabelText('username'))).toBeResolved()
          expectAsync(fireEvent.${eventMethod}(getByLabelText('username'))).toBeResolvedTo("foo")
        })
        `,
				options: [{ eventModule: 'fireEvent' }] as const,
			})),
		]),

		...USER_EVENT_ASYNC_FRAMEWORKS.flatMap((testingFramework) => [
			{
				code: `
				import userEvent from '${testingFramework}'
				test('setup method called is valid', () => {
					userEvent.setup()
				})
				`,
				options: [{ eventModule: 'userEvent' }] as const,
			},
			{
				code: `
				import userEvent from '${testingFramework}'
				function customSetup() {
					return {
						user: userEvent.setup()
					};
				}
				test('setup method called and returned is valid', () => {
					const {user} = customSetup();
				})
				`,
				options: [{ eventModule: 'userEvent' }] as const,
			},
			{
				code: `
				import userEvent from '${testingFramework}'
				const customSetup = () => userEvent.setup();
				test('setup method called and returned as arrow function body is valid', () => {
					const user = customSetup();
				})
				`,
				options: [{ eventModule: 'userEvent' }] as const,
			},
			{
				code: `
				import userEvent from '${testingFramework}'
				function customSetup() {
					const user = userEvent.setup();
					return { user };
				}
				test('setup method called and returned is valid', () => {
					const { user } = customSetup();
				})
				`,
				options: [{ eventModule: 'userEvent' }] as const,
			},
			...USER_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import userEvent from '${testingFramework}'
        test('event method not called is valid', () => {
          userEvent.${eventMethod}
        })
        `,
				options: [{ eventModule: 'userEvent' }] as const,
			})),
			...USER_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import userEvent from '${testingFramework}'
        test('promise from event method handled through TypeScript assertions is valid', async () => {
          await (userEvent.${eventMethod}(getByLabelText('username')) as Promise<void>)
          await (userEvent.${eventMethod}(getByLabelText('username')) satisfies Promise<void>)
          await userEvent.${eventMethod}(getByLabelText('username'))!
          const promise = userEvent.${eventMethod}(getByLabelText('username')) as Promise<void>
          await promise!
        })
        `,
				options: [{ eventModule: 'userEvent' }] as const,
			})),
			...USER_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import userEvent from '${testingFramework}'
        test('await promise from event method is valid', async () => {
          await userEvent.${eventMethod}(getByLabelText('username'))
        })
        `,
				options: [{ eventModule: 'userEvent' }] as const,
			})),
			...USER_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import userEvent from '${testingFramework}'
        test('await several promises from event methods is valid', async () => {
          await userEvent.${eventMethod}(getByLabelText('username'))
          await userEvent.${eventMethod}(getByLabelText('username'))
        })
        `,
				options: [{ eventModule: 'userEvent' }] as const,
			})),
			...USER_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import userEvent from '${testingFramework}'
        test('await promise kept in a var from event method is valid', async () => {
          const promise = userEvent.${eventMethod}(getByLabelText('username'))
          await promise
        })
        `,
				options: [{ eventModule: 'userEvent' }] as const,
			})),
			...USER_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import userEvent from '${testingFramework}'
        test('chain then method to promise from event method is valid', async (done) => {
          userEvent.${eventMethod}(getByLabelText('username'))
            .then(() => { done() })
        })
        `,
				options: [{ eventModule: 'userEvent' }] as const,
			})),
			...USER_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import userEvent from '${testingFramework}'
        test('chain catch method to promise from event method is valid', async (done) => {
          userEvent.${eventMethod}(getByLabelText('username'))
            .catch((error) => { done() })
        })
        `,
				options: [{ eventModule: 'userEvent' }] as const,
			})),
			...USER_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import userEvent from '${testingFramework}'
        test('chain finally method to promise from event method is valid', async (done) => {
          userEvent.${eventMethod}(getByLabelText('username'))
            .finally(() => { done() })
        })
        `,
				options: [{ eventModule: 'userEvent' }] as const,
			})),
			...USER_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import userEvent from '${testingFramework}'
        test('chain then method to several promises from event methods is valid', async (done) => {
          userEvent.${eventMethod}(getByLabelText('username')).then(() => {
            userEvent.${eventMethod}(getByLabelText('username')).then(() => { done() })
          })
        })
        `,
				options: [{ eventModule: 'userEvent' }] as const,
			})),
			{
				code: `
        import userEvent from '${testingFramework}'
        test('event methods wrapped with Promise.all are valid', async () => {
          await Promise.all([
            userEvent.${USER_EVENT_ASYNC_FUNCTIONS[0]}(getByText('Click me')),
            userEvent.${USER_EVENT_ASYNC_FUNCTIONS[1]}(getByText('Click me')),
          ])
        })
        `,
				options: [{ eventModule: 'userEvent' }] as const,
			},
			...USER_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import userEvent from '${testingFramework}'
        test('return promise from event methods is valid', () => {
          function triggerEvent() {
            doSomething()
            return userEvent.${eventMethod}(getByLabelText('username'))
          }
        })
        `,
				options: [{ eventModule: 'userEvent' }] as const,
			})),
			...USER_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import userEvent from '${testingFramework}'
        test('await promise returned from function wrapping event method is valid', () => {
          function triggerEvent() {
            doSomething()
            return userEvent.${eventMethod}(getByLabelText('username'))
          }

          await triggerEvent()
        })
        `,
				options: [{ eventModule: 'userEvent' }] as const,
			})),
			...USER_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import userEvent from '${testingFramework}'
        test('await promise assigned to a variable from function wrapping event method is valid', () => {
          function triggerEvent() {
            doSomething()
            return userEvent.${eventMethod}(getByLabelText('username'))
          }

          const result = await triggerEvent()
          expect(result).toBe(undefined)
        })
        `,
				options: [{ eventModule: 'userEvent' }] as const,
			})),
			...USER_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import userEvent from '${testingFramework}'
        test('await expression that evaluates to promise is valid', async () => {
          await (null, userEvent.${eventMethod}(getByLabelText('username')));
		  await (condition ? null : userEvent.${eventMethod}(getByLabelText('username')));
		  await (condition && userEvent.${eventMethod}(getByLabelText('username')));
		  await (userEvent.${eventMethod}(getByLabelText('username')) || userEvent.${eventMethod}(getByLabelText('username')));
		  await (userEvent.${eventMethod}(getByLabelText('username')) ?? userEvent.${eventMethod}(getByLabelText('username')));
        })
        `,
				options: [{ eventModule: 'userEvent' }] as const,
			})),
			...USER_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				settings: {
					'testing-library/utils-module': 'test-utils',
				},
				code: `
        import userEvent from 'somewhere-else'
        test('unhandled promise from event not related to TL is valid', async () => {
          userEvent.${eventMethod}(getByLabelText('username'))
        })
        `,
				options: [{ eventModule: 'userEvent' }] as const,
			})),
			...USER_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				settings: {
					'testing-library/utils-module': 'test-utils',
				},
				code: `
        import userEvent from 'test-utils'
        test('await promise from event method imported from custom module is valid', async () => {
          await userEvent.${eventMethod}(getByLabelText('username'))
        })
        `,
				options: [{ eventModule: 'userEvent' }] as const,
			})),
			...USER_EVENT_ASYNC_FUNCTIONS.map((eventMethod) => ({
				code: `
        import userEvent from '${testingFramework}'
        test('await promise from userEvent relying on default options', async () => {
          await userEvent.${eventMethod}(getByLabelText('username'))
        })
        `,
			})),
			{
				// edge case for coverage:
				// valid use case without call expression
				// so there is no innermost function scope found
				code: `
        import userEvent from 'test-utils'
        test('edge case for innermost function without call expression', async () => {
          function triggerEvent() {
              doSomething()
              return userEvent.focus(getByLabelText('username'))
            }

          const reassignedFunction = triggerEvent
        })
        `,
				options: [{ eventModule: 'userEvent' }] as const,
			},
			{
				code: `
        import userEvent from '${USER_EVENT_ASYNC_FRAMEWORKS[0]}'
				import { fireEvent } from '${FIRE_EVENT_ASYNC_FRAMEWORKS[0]}'
        test('await promises from multiple event modules', async () => {
          await fireEvent.click(getByLabelText('username'))
          await userEvent.click(getByLabelText('username'))
        })
        `,
				options: [{ eventModule: ['userEvent', 'fireEvent'] }] as Options,
			},
		]),
	],

	invalid: [
		...FIRE_EVENT_ASYNC_FRAMEWORKS.flatMap((testingFramework) => [
			...FIRE_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						code: `
      import { fireEvent } from '${testingFramework}'
      test('unhandled promise from event method is invalid', () => {
        fireEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
						errors: [
							{
								line: 4,
								column: 9,
								endColumn: 19 + eventMethod.length,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
						],
						options: [{ eventModule: 'fireEvent' }],
						output: `
      import { fireEvent } from '${testingFramework}'
      test('unhandled promise from event method is invalid', async () => {
        await fireEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
					}) as const
			),
			...FIRE_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						code: `
      import { fireEvent } from '${testingFramework}'

      fireEvent.${eventMethod}(getByLabelText('username'))
      `,
						errors: [
							{
								line: 4,
								column: 7,
								endColumn: 17 + eventMethod.length,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
						],
						options: [{ eventModule: 'fireEvent' }],
						output: null,
					}) as const
			),
			...FIRE_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						code: `
      import { fireEvent } from '${testingFramework}'

      function run() {
        fireEvent.${eventMethod}(getByLabelText('username'))
      }

      test('should handle external function', run)
      `,
						errors: [
							{
								line: 5,
								column: 9,
								endColumn: 19 + eventMethod.length,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
						],
						options: [{ eventModule: 'fireEvent' }],
						output: `
      import { fireEvent } from '${testingFramework}'

      async function run() {
        await fireEvent.${eventMethod}(getByLabelText('username'))
      }

      test('should handle external function', run)
      `,
					}) as const
			),
			...FIRE_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						code: `
      import { fireEvent as testingLibraryFireEvent } from '${testingFramework}'
      test('unhandled promise from aliased event method is invalid', async () => {
        testingLibraryFireEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
						errors: [
							{
								line: 4,
								column: 9,
								endColumn: 33 + eventMethod.length,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
						],
						options: [{ eventModule: 'fireEvent' }],
						output: `
      import { fireEvent as testingLibraryFireEvent } from '${testingFramework}'
      test('unhandled promise from aliased event method is invalid', async () => {
        await testingLibraryFireEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
					}) as const
			),
			...FIRE_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						code: `
      import * as testingLibrary from '${testingFramework}'
      test('unhandled promise from wildcard imported event method is invalid', async () => {
        testingLibrary.fireEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
						errors: [
							{
								line: 4,
								column: 9,
								endColumn: 34 + eventMethod.length,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
						],
						options: [{ eventModule: 'fireEvent' }],
						output: `
      import * as testingLibrary from '${testingFramework}'
      test('unhandled promise from wildcard imported event method is invalid', async () => {
        await testingLibrary.fireEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
					}) as const
			),
			...FIRE_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						code: `
      import { fireEvent } from '${testingFramework}'
      test('several unhandled promises from event methods is invalid', async function() {
        fireEvent.${eventMethod}(getByLabelText('username'))
        fireEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
						errors: [
							{
								line: 4,
								column: 9,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
							{
								line: 5,
								column: 9,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
						],
						options: [{ eventModule: 'fireEvent' }],
						output: `
      import { fireEvent } from '${testingFramework}'
      test('several unhandled promises from event methods is invalid', async function() {
        await fireEvent.${eventMethod}(getByLabelText('username'))
        await fireEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
					}) as const
			),
			...FIRE_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						settings: {
							'testing-library/utils-module': 'test-utils',
						},
						code: `
      import { fireEvent } from '${testingFramework}'
      test('unhandled promise from event method with aggressive reporting opted-out is invalid', function() {
        fireEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
						errors: [
							{
								line: 4,
								column: 9,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
						],
						options: [{ eventModule: 'fireEvent' }],
						output: `
      import { fireEvent } from '${testingFramework}'
      test('unhandled promise from event method with aggressive reporting opted-out is invalid', async function() {
        await fireEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
					}) as const
			),
			...FIRE_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						settings: {
							'testing-library/utils-module': 'test-utils',
						},
						code: `
      import { fireEvent } from 'test-utils' // implicitly using ${testingFramework}
      test(
      'unhandled promise from event method imported from custom module with aggressive reporting opted-out is invalid',
      () => {
        fireEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
						errors: [
							{
								line: 6,
								column: 9,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
						],
						options: [{ eventModule: 'fireEvent' }],
						output: `
      import { fireEvent } from 'test-utils' // implicitly using ${testingFramework}
      test(
      'unhandled promise from event method imported from custom module with aggressive reporting opted-out is invalid',
      async () => {
        await fireEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
					}) as const
			),
			...FIRE_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						settings: {
							'testing-library/utils-module': 'test-utils',
						},
						code: `
      import { fireEvent } from '${testingFramework}'
      test(
      'unhandled promise from event method imported from default module with aggressive reporting opted-out is invalid',
      () => {
        fireEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
						errors: [
							{
								line: 6,
								column: 9,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
						],
						options: [{ eventModule: 'fireEvent' }],
						output: `
      import { fireEvent } from '${testingFramework}'
      test(
      'unhandled promise from event method imported from default module with aggressive reporting opted-out is invalid',
      async () => {
        await fireEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
					}) as const
			),

			...FIRE_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						code: `
      import { fireEvent } from '${testingFramework}'
      test(
      'unhandled promise from event method kept in a var is invalid',
      () => {
        const promise = fireEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
						errors: [
							{
								line: 6,
								column: 25,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
						],
						options: [{ eventModule: 'fireEvent' }],
						output: `
      import { fireEvent } from '${testingFramework}'
      test(
      'unhandled promise from event method kept in a var is invalid',
      async () => {
        const promise = await fireEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
					}) as const
			),
			...FIRE_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						code: `
      import { fireEvent } from '${testingFramework}'
      test('unhandled promise returned from function wrapping event method is invalid', () => {
        function triggerEvent() {
          doSomething()
          return fireEvent.${eventMethod}(getByLabelText('username'))
        }

        triggerEvent()
      })
      `,
						errors: [
							{
								line: 9,
								column: 9,
								messageId: 'awaitAsyncEventWrapper',
								data: { name: 'triggerEvent' },
							},
						],
						options: [{ eventModule: 'fireEvent' }],
						output: `
      import { fireEvent } from '${testingFramework}'
      test('unhandled promise returned from function wrapping event method is invalid', async () => {
        function triggerEvent() {
          doSomething()
          return fireEvent.${eventMethod}(getByLabelText('username'))
        }

        await triggerEvent()
      })
      `,
					}) as const
			),
			...FIRE_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						code: `
      import { fireEvent } from '${testingFramework}'
      test('unhandled promise assigned to a variable returned from function wrapping event method is invalid', () => {
        function triggerEvent() {
          doSomething()
          return fireEvent.${eventMethod}(getByLabelText('username'))
        }

        const result = triggerEvent()
        expect(result).toBe(undefined)
      })
      `,
						errors: [
							{
								line: 9,
								column: 24,
								messageId: 'awaitAsyncEventWrapper',
								data: { name: 'triggerEvent' },
							},
						],
						options: [{ eventModule: 'fireEvent' }],
						output: `
      import { fireEvent } from '${testingFramework}'
      test('unhandled promise assigned to a variable returned from function wrapping event method is invalid', async () => {
        function triggerEvent() {
          doSomething()
          return fireEvent.${eventMethod}(getByLabelText('username'))
        }

        const result = await triggerEvent()
        expect(result).toBe(undefined)
      })
      `,
					}) as const
			),
			...FIRE_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						code: `
      import { fireEvent } from '${testingFramework}'

      function triggerEvent() {
        doSomething()
        return fireEvent.${eventMethod}(getByLabelText('username'))
      }

      triggerEvent()
      `,
						errors: [
							{
								line: 9,
								column: 7,
								messageId: 'awaitAsyncEventWrapper',
								data: { name: 'triggerEvent' },
							},
						],
						options: [{ eventModule: 'fireEvent' }],
						output: null,
					}) as const
			),
		]),
		...USER_EVENT_ASYNC_FUNCTIONS.map(
			(eventMethod) =>
				({
					settings: {
						'testing-library/utils-module': 'test-utils',
					},
					code: `
      import { userEvent } from 'test-utils'
      test('unhandled promise from userEvent imported from custom module is invalid', () => {
        userEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
					errors: [
						{
							line: 4,
							column: 9,
							endColumn: 19 + eventMethod.length,
							messageId: 'awaitAsyncEvent',
							data: { name: eventMethod },
						},
					],
					options: [{ eventModule: 'userEvent' }],
					output: `
      import { userEvent } from 'test-utils'
      test('unhandled promise from userEvent imported from custom module is invalid', async () => {
        await userEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
				}) as const
		),
		...USER_EVENT_ASYNC_FUNCTIONS.map(
			(eventMethod) =>
				({
					settings: {
						'testing-library/utils-module': 'test-utils',
					},
					code: `
      const { userEvent } = require('test-utils')
      test('unhandled promise from userEvent required from custom module is invalid', () => {
        userEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
					errors: [
						{
							line: 4,
							column: 9,
							endColumn: 19 + eventMethod.length,
							messageId: 'awaitAsyncEvent',
							data: { name: eventMethod },
						},
					],
					options: [{ eventModule: 'userEvent' }],
					output: `
      const { userEvent } = require('test-utils')
      test('unhandled promise from userEvent required from custom module is invalid', async () => {
        await userEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
				}) as const
		),
		...USER_EVENT_ASYNC_FUNCTIONS.map(
			(eventMethod) =>
				({
					settings: {
						'testing-library/utils-module': 'test-utils',
					},
					code: `
      import { userEvent as ue } from 'test-utils'
      test('unhandled promise from aliased userEvent imported from custom module is invalid', () => {
        ue.${eventMethod}(getByLabelText('username'))
      })
      `,
					errors: [
						{
							line: 4,
							column: 9,
							endColumn: 12 + eventMethod.length,
							messageId: 'awaitAsyncEvent',
							data: { name: eventMethod },
						},
					],
					options: [{ eventModule: 'userEvent' }],
					output: `
      import { userEvent as ue } from 'test-utils'
      test('unhandled promise from aliased userEvent imported from custom module is invalid', async () => {
        await ue.${eventMethod}(getByLabelText('username'))
      })
      `,
				}) as const
		),
		...USER_EVENT_ASYNC_FRAMEWORKS.flatMap((testingFramework) => [
			...USER_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						code: `
      import userEvent from '${testingFramework}'
      test('unhandled promise from event method is invalid', () => {
        userEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
						errors: [
							{
								line: 4,
								column: 9,
								endColumn: 19 + eventMethod.length,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
						],
						options: [{ eventModule: 'userEvent' }],
						output: `
      import userEvent from '${testingFramework}'
      test('unhandled promise from event method is invalid', async () => {
        await userEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
					}) as const
			),
			...USER_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						code: `
      import userEvent from '${testingFramework}'

      userEvent.${eventMethod}(getByLabelText('username'))
      `,
						errors: [
							{
								line: 4,
								column: 7,
								endColumn: 17 + eventMethod.length,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
						],
						options: [{ eventModule: 'userEvent' }],
						output: null,
					}) as const
			),
			...USER_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						code: `
      import testingLibraryUserEvent from '${testingFramework}'
      test('unhandled promise imported from alternate name event method is invalid', () => {
        testingLibraryUserEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
						errors: [
							{
								line: 4,
								column: 9,
								endColumn: 33 + eventMethod.length,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
						],
						options: [{ eventModule: 'userEvent' }],
						output: `
      import testingLibraryUserEvent from '${testingFramework}'
      test('unhandled promise imported from alternate name event method is invalid', async () => {
        await testingLibraryUserEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
					}) as const
			),
			...USER_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						code: `
      import userEvent from '${testingFramework}'
      test('several unhandled promises from event methods is invalid', () => {
        userEvent.${eventMethod}(getByLabelText('username'))
        userEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
						errors: [
							{
								line: 4,
								column: 9,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
							{
								line: 5,
								column: 9,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
						],
						options: [{ eventModule: 'userEvent' }],
						output: `
      import userEvent from '${testingFramework}'
      test('several unhandled promises from event methods is invalid', async () => {
        await userEvent.${eventMethod}(getByLabelText('username'))
        await userEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
					}) as const
			),
			...USER_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						code: `
      import userEvent from '${testingFramework}'
      test(
      'unhandled promise from event method kept in a var is invalid',
      () => {
        const promise = userEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
						errors: [
							{
								line: 6,
								column: 25,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
						],
						options: [{ eventModule: 'userEvent' }],
						output: `
      import userEvent from '${testingFramework}'
      test(
      'unhandled promise from event method kept in a var is invalid',
      async () => {
        const promise = await userEvent.${eventMethod}(getByLabelText('username'))
      })
      `,
					}) as const
			),
			...USER_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						code: `
      import userEvent from '${testingFramework}'
      test('unhandled promise returned from function wrapping event method is invalid', function() {
        function triggerEvent() {
          doSomething()
          return userEvent.${eventMethod}(getByLabelText('username'))
        }

        triggerEvent()
      })
      `,
						errors: [
							{
								line: 9,
								column: 9,
								messageId: 'awaitAsyncEventWrapper',
								data: { name: 'triggerEvent' },
							},
						],
						options: [{ eventModule: 'userEvent' }],
						output: `
      import userEvent from '${testingFramework}'
      test('unhandled promise returned from function wrapping event method is invalid', async function() {
        function triggerEvent() {
          doSomething()
          return userEvent.${eventMethod}(getByLabelText('username'))
        }

        await triggerEvent()
      })
      `,
					}) as const
			),
			...USER_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						code: `
      import userEvent from '${testingFramework}'
      test('unhandled promise assigned to a variable returned from function wrapping event method is invalid', function() {
        function triggerEvent() {
          doSomething()
          return userEvent.${eventMethod}(getByLabelText('username'))
        }

        const result = triggerEvent()
        expect(result).toBe(undefined)
      })
      `,
						errors: [
							{
								line: 9,
								column: 24,
								messageId: 'awaitAsyncEventWrapper',
								data: { name: 'triggerEvent' },
							},
						],
						options: [{ eventModule: 'userEvent' }],
						output: `
      import userEvent from '${testingFramework}'
      test('unhandled promise assigned to a variable returned from function wrapping event method is invalid', async function() {
        function triggerEvent() {
          doSomething()
          return userEvent.${eventMethod}(getByLabelText('username'))
        }

        const result = await triggerEvent()
        expect(result).toBe(undefined)
      })
      `,
					}) as const
			),
			...USER_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						code: `
      import userEvent from '${testingFramework}'

      function triggerEvent() {
        doSomething()
        return userEvent.${eventMethod}(getByLabelText('username'))
      }

      triggerEvent()
      `,
						errors: [
							{
								line: 9,
								column: 7,
								messageId: 'awaitAsyncEventWrapper',
								data: { name: 'triggerEvent' },
							},
						],
						options: [{ eventModule: 'userEvent' }],
						output: null,
					}) as const
			),
			...USER_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						code: `
		import userEvent from '${testingFramework}'
		test('unhandled expression that evaluates to promise is invalid', () => {
			condition ? null : (null, true && userEvent.${eventMethod}(getByLabelText('username')));
		});
      `,
						errors: [
							{
								line: 4,
								column: 38,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
						],
						options: [{ eventModule: 'userEvent' }],
						output: `
		import userEvent from '${testingFramework}'
		test('unhandled expression that evaluates to promise is invalid', async () => {
			condition ? null : (null, true && await userEvent.${eventMethod}(getByLabelText('username')));
		});
      `,
					}) as const
			),
			...USER_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						code: `
		import userEvent from '${testingFramework}'
		test('handled AND expression with left promise is invalid', async () => {
			await (userEvent.${eventMethod}(getByLabelText('username')) && userEvent.${eventMethod}(getByLabelText('username')));
		});
      `,
						errors: [
							{
								line: 4,
								column: 11,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
						],
						options: [{ eventModule: 'userEvent' }],
						output: `
		import userEvent from '${testingFramework}'
		test('handled AND expression with left promise is invalid', async () => {
			await (await userEvent.${eventMethod}(getByLabelText('username')) && userEvent.${eventMethod}(getByLabelText('username')));
		});
      `,
					}) as const
			),
			...USER_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						code: `
		import userEvent from '${testingFramework}'
		test('voided promise is invalid', async () => {
			await void userEvent.${eventMethod}(getByLabelText('username'));
			await (userEvent.${eventMethod}(getByLabelText('username')), null);
		});
      `,
						errors: [
							{
								line: 4,
								column: 15,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
							{
								line: 5,
								column: 11,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
						],
						options: [{ eventModule: 'userEvent' }],
						output: `
		import userEvent from '${testingFramework}'
		test('voided promise is invalid', async () => {
			await void await userEvent.${eventMethod}(getByLabelText('username'));
			await (await userEvent.${eventMethod}(getByLabelText('username')), null);
		});
      `,
					}) as const
			),
			...USER_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						code: `
        import userEvent from '${testingFramework}'
        test('unhandled promise from event method called from userEvent.setup() return value is invalid', () => {
          const user = userEvent.setup();
          user.${eventMethod}(getByLabelText('username'))
        })
        `,
						errors: [
							{
								line: 5,
								column: 11,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
						],
						options: [{ eventModule: 'userEvent' }],
						output: `
        import userEvent from '${testingFramework}'
        test('unhandled promise from event method called from userEvent.setup() return value is invalid', async () => {
          const user = userEvent.setup();
          await user.${eventMethod}(getByLabelText('username'))
        })
        `,
					}) as const
			),
			// This covers the example in the docs:
			// https://testing-library.com/docs/user-event/intro#writing-tests-with-userevent
			...USER_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						code: `
        import userEvent from '${testingFramework}'
        test('unhandled promise from event method called from destructured custom setup function is invalid', () => {
          function customSetup(jsx) {
            return {
              user: userEvent.setup(),
              ...render(jsx)
            }
          }
          const { user } = customSetup(<MyComponent />);
          user.${eventMethod}(getByLabelText('username'))
        })
        `,
						errors: [
							{
								line: 11,
								column: 11,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
						],
						options: [{ eventModule: 'userEvent' }],
						output: `
        import userEvent from '${testingFramework}'
        test('unhandled promise from event method called from destructured custom setup function is invalid', async () => {
          function customSetup(jsx) {
            return {
              user: userEvent.setup(),
              ...render(jsx)
            }
          }
          const { user } = customSetup(<MyComponent />);
          await user.${eventMethod}(getByLabelText('username'))
        })
        `,
					}) as const
			),
			...USER_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						code: `
        import userEvent from '${testingFramework}'
        test('unhandled promise from aliased event method called from destructured custom setup function is invalid', () => {
          function customSetup(jsx) {
            return {
              foo: userEvent.setup(),
              bar: userEvent.setup(),
              ...render(jsx)
            }
          }
          const { foo, bar: myUser } = customSetup(<MyComponent />);
          myUser.${eventMethod}(getByLabelText('username'))
          foo.${eventMethod}(getByLabelText('username'))
        })
        `,
						errors: [
							{
								line: 12,
								column: 11,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
							{
								line: 13,
								column: 11,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
						],
						options: [{ eventModule: 'userEvent' }],
						output: `
        import userEvent from '${testingFramework}'
        test('unhandled promise from aliased event method called from destructured custom setup function is invalid', async () => {
          function customSetup(jsx) {
            return {
              foo: userEvent.setup(),
              bar: userEvent.setup(),
              ...render(jsx)
            }
          }
          const { foo, bar: myUser } = customSetup(<MyComponent />);
          await myUser.${eventMethod}(getByLabelText('username'))
          await foo.${eventMethod}(getByLabelText('username'))
        })
        `,
					}) as const
			),
			...USER_EVENT_ASYNC_FUNCTIONS.map(
				(eventMethod) =>
					({
						code: `
        import userEvent from '${testingFramework}'
        test('unhandled promise from setup reference in custom setup function is invalid', () => {
          function customSetup(jsx) {
            const u = userEvent.setup()
            return {
              foo: u,
              bar: u,
              ...render(jsx)
            }
          }
          const { foo, bar: myUser } = customSetup(<MyComponent />);
          myUser.${eventMethod}(getByLabelText('username'))
          foo.${eventMethod}(getByLabelText('username'))
        })
        `,
						errors: [
							{
								line: 13,
								column: 11,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
							{
								line: 14,
								column: 11,
								messageId: 'awaitAsyncEvent',
								data: { name: eventMethod },
							},
						],
						options: [{ eventModule: 'userEvent' }],
						output: `
        import userEvent from '${testingFramework}'
        test('unhandled promise from setup reference in custom setup function is invalid', async () => {
          function customSetup(jsx) {
            const u = userEvent.setup()
            return {
              foo: u,
              bar: u,
              ...render(jsx)
            }
          }
          const { foo, bar: myUser } = customSetup(<MyComponent />);
          await myUser.${eventMethod}(getByLabelText('username'))
          await foo.${eventMethod}(getByLabelText('username'))
        })
        `,
					}) as const
			),
		]),
		{
			code: `
      import userEvent from '${USER_EVENT_ASYNC_FRAMEWORKS[0]}'
      import { fireEvent } from '${FIRE_EVENT_ASYNC_FRAMEWORKS[0]}'
      test('unhandled promises from multiple event modules', () => {
        fireEvent.click(getByLabelText('username'))
        userEvent.click(getByLabelText('username'))
      })
      `,
			errors: [
				{
					line: 5,
					column: 9,
					messageId: 'awaitAsyncEvent',
					data: { name: 'click' },
				},
				{
					line: 6,
					column: 9,
					messageId: 'awaitAsyncEvent',
					data: { name: 'click' },
				},
			],
			options: [{ eventModule: ['userEvent', 'fireEvent'] }] as Options,
			output: `
      import userEvent from '${USER_EVENT_ASYNC_FRAMEWORKS[0]}'
      import { fireEvent } from '${FIRE_EVENT_ASYNC_FRAMEWORKS[0]}'
      test('unhandled promises from multiple event modules', async () => {
        await fireEvent.click(getByLabelText('username'))
        await userEvent.click(getByLabelText('username'))
      })
      `,
		},
		{
			code: `
      import userEvent from '${USER_EVENT_ASYNC_FRAMEWORKS[0]}'
      import { fireEvent } from '${FIRE_EVENT_ASYNC_FRAMEWORKS[0]}'
			test('unhandled promise from userEvent relying on default options', async function() {
        fireEvent.click(getByLabelText('username'))
        userEvent.click(getByLabelText('username'))
      })
      `,
			errors: [
				{
					line: 6,
					column: 9,
					messageId: 'awaitAsyncEvent',
					data: { name: 'click' },
				},
			],
			output: `
      import userEvent from '${USER_EVENT_ASYNC_FRAMEWORKS[0]}'
      import { fireEvent } from '${FIRE_EVENT_ASYNC_FRAMEWORKS[0]}'
			test('unhandled promise from userEvent relying on default options', async function() {
        fireEvent.click(getByLabelText('username'))
        await userEvent.click(getByLabelText('username'))
      })
      `,
		},
		{
			code: `
			import userEvent from '${USER_EVENT_ASYNC_FRAMEWORKS[0]}'
			test('setup method called is valid', () => {
				const foo = [];
				foo.forEach(() => {
					userEvent.click();
				});
			})
				`,
			errors: [
				{
					line: 6,
					column: 6,
					messageId: 'awaitAsyncEvent',
					data: { name: 'click' },
				},
			],
		},
	],
});
