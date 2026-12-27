import rule from '../../src/rules/await-async-utils';
import { ASYNC_UTILS } from '../../src/utils';
import { createRuleTester } from '../test-utils';

import type { MessageIds } from '../../src/rules/await-async-utils';
import type {
	InvalidTestCase,
	ValidTestCase,
} from '@typescript-eslint/rule-tester';

type RuleValidTestCase = ValidTestCase<[]>;
type RuleInvalidTestCase = InvalidTestCase<MessageIds, []>;

const ruleTester = createRuleTester();

const SUPPORTED_TESTING_FRAMEWORKS = [
	'@testing-library/dom',
	'@testing-library/angular',
	'@testing-library/react',
	'@testing-library/vue',
	'@marko/testing-library',
];

ruleTester.run(rule.name, rule, {
	valid: SUPPORTED_TESTING_FRAMEWORKS.flatMap((testingFramework) => [
		...ASYNC_UTILS.map<RuleValidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util directly waited with await operator is valid', async () => {
          doSomethingElse();
          await ${asyncUtil}(() => getByLabelText('email'));
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleValidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util promise saved in var and waited with await operator is valid', async () => {
          doSomethingElse();
          const aPromise = ${asyncUtil}(() => getByLabelText('email'));
          await aPromise;
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleValidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util not called is valid', () => {
          expect(${asyncUtil}).toBeDefined();
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleValidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util directly chained with then is valid', () => {
          doSomethingElse();
          ${asyncUtil}(() => getByLabelText('email')).then(() => { console.log('done') });
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleValidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util directly chained with catch is valid', () => {
          doSomethingElse();
          ${asyncUtil}(() => getByLabelText('email')).catch((error) => { console.log('done') });
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleValidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util directly chained with finally is valid', () => {
          doSomethingElse();
          ${asyncUtil}(() => getByLabelText('email')).finally(() => { console.log('done') });
        });
      `,
		})),
		...ASYNC_UTILS.map((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util expect chained with .resolves is valid', () => {
          doSomethingElse();
          expect(${asyncUtil}(() => getByLabelText('email'))).resolves.toBe("foo");
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleValidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util expect chained with .toResolve is valid', () => {
          doSomethingElse();
          expect(${asyncUtil}(() => getByLabelText('email'))).toResolve();
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleValidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util expect chained with jasmine async matchers are valid', () => {
          doSomethingElse();
          expectAsync(${asyncUtil}(() => getByLabelText('email'))).toBeRejected();
          expectAsync(${asyncUtil}(() => getByLabelText('email'))).toBeRejectedWith("bar");
          expectAsync(${asyncUtil}(() => getByLabelText('email'))).toBeRejectedWithError("bar");
          expectAsync(${asyncUtil}(() => getByLabelText('email'))).toBeResolved();
          expectAsync(${asyncUtil}(() => getByLabelText('email'))).toBeResolvedTo("bar");
          expectAsync(${asyncUtil}(() => getByLabelText('email'))).toBePending();
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleValidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util promise saved in var and chained with then is valid', () => {
          doSomethingElse();
          const aPromise = ${asyncUtil}(() => getByLabelText('email'));
          aPromise.then(() => { console.log('done') });
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleValidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util directly returned in arrow function is valid', async () => {
          const makeCustomWait = () =>
            ${asyncUtil}(() =>
              document.querySelector('div.getOuttaHere')
            );
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleValidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util explicitly returned in arrow function is valid', async () => {
          const makeCustomWait = () => {
            return ${asyncUtil}(() =>
              document.querySelector('div.getOuttaHere')
            );
          };
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleValidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util returned in regular function is valid', async () => {
          function makeCustomWait() {
            return ${asyncUtil}(() =>
              document.querySelector('div.getOuttaHere')
            );
          }
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleValidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util promise saved in var and returned in function is valid', async () => {
          const makeCustomWait = () => {
            const aPromise =  ${asyncUtil}(() =>
              document.querySelector('div.getOuttaHere')
            );

            doSomethingElse();

            return aPromise;
          };
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleValidTestCase>((asyncUtil) => ({
			settings: {
				'testing-library/utils-module': 'test-utils',
			},
			code: `
        import { ${asyncUtil} } from 'some-other-library'; // rather than ${testingFramework}
        test(
        'aggressive reporting disabled - util "${asyncUtil}" which is not related to testing library is valid',
        async () => {
          doSomethingElse();
          ${asyncUtil}();
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleValidTestCase>((asyncUtil) => ({
			settings: {
				'testing-library/utils-module': 'test-utils',
			},
			code: `
        import * as asyncUtils from 'some-other-library'; // rather than ${testingFramework}
        test(
        'aggressive reporting disabled - util "asyncUtils.${asyncUtil}" which is not related to testing library is valid',
        async () => {
          doSomethingElse();
          asyncUtils.${asyncUtil}();
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleValidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util used in with Promise.all() is valid', async () => {
          await Promise.all([
            ${asyncUtil}(callback1),
            ${asyncUtil}(callback2),
          ]);
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleValidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util used in with Promise.all() with an await is valid', async () => {
          await Promise.all([
            await ${asyncUtil}(callback1),
            await ${asyncUtil}(callback2),
          ]);
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleValidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util used in with Promise.all() with ".then" is valid', async () => {
          Promise.all([
            ${asyncUtil}(callback1),
            ${asyncUtil}(callback2),
          ]).then(() => console.log('foo'));
        });
      `,
		})),
		{
			code: `
        import { waitFor, waitForElementToBeRemoved } from '${testingFramework}';
        test('combining different async methods with Promise.all does not throw an error', async () => {
          await Promise.all([
            waitFor(() => getByLabelText('email')),
            waitForElementToBeRemoved(() => document.querySelector('div.getOuttaHere')),
          ])
        });
      `,
		},
		{
			code: `
        import { waitForElementToBeRemoved } from '${testingFramework}';
        test('waitForElementToBeRemoved receiving element rather than callback is valid', async () => {
          doSomethingElse();
          const emailInput = getByLabelText('email');
          await waitForElementToBeRemoved(emailInput);
        });
      `,
		},
		...ASYNC_UTILS.map<RuleValidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util handled through TypeScript assertions is valid', async () => {
          await (${asyncUtil}(callback) as Promise<void>);
          await (${asyncUtil}(callback) satisfies Promise<void>);
          await ${asyncUtil}(callback)!;
          const promise = ${asyncUtil}(callback) as Promise<void>;
          await promise!;
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleValidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util used in Promise.allSettled + await expression is valid', async () => {
          await Promise.allSettled([
            ${asyncUtil}(callback1),
            ${asyncUtil}(callback2),
          ]);
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleValidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util used in Promise.allSettled + then method is valid', async () => {
          Promise.allSettled([
            ${asyncUtil}(callback1),
            ${asyncUtil}(callback2),
          ]).then(() => {})
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleValidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';

        function waitForSomethingAsync() {
          return ${asyncUtil}(() => somethingAsync())
        }

        test('handled promise from function wrapping ${asyncUtil} util is valid', async () => {
          await waitForSomethingAsync()
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleValidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';

        function waitForSomethingAsync() {
          return ${asyncUtil}(() => somethingAsync())
        }

        test('handled promise in variable declaration from function wrapping ${asyncUtil} util is valid', async () => {
          const result = await waitForSomethingAsync()
          expect(result).toBe('foo')
        });
      `,
		})),
		{
			code: `
      test('using unrelated promises with Promise.all is valid', async () => {
        Promise.all([
          waitForNotRelatedToTestingLibrary(), // completely unrelated to ${testingFramework}
          promise1,
          await foo().then(() => baz())
        ])
      })
      `,
		},
		{
			// edge case for coverage
			// valid async query usage without any function defined
			// so there is no innermost function scope found
			code: `
        import { waitFor } from '${testingFramework}';
        test('edge case for no innermost function scope', () => {
          const foo = waitFor
        })
      `,
		},
		{
			// edge case for coverage: CallExpressions without deepest identifiers
			code: `
        import { waitFor } from '${testingFramework}';
        test('coverage test for CallExpressions without identifiers', () => {
          const asyncUtil = waitFor

          // These CallExpressions have no deepest identifier:
          const funcs = [() => console.log('test')]
          const obj = { [Symbol.iterator]: () => 'symbol' }

          funcs[0]()
          obj[Symbol.iterator]()
          (function() { return 'iife' })()
        });
      `,
		},
		...ASYNC_UTILS.map<RuleValidTestCase>((asyncUtil) => ({
			code: `
				// implicitly using ${testingFramework}
        function setup() {
          const utils = render(<MyComponent />);

          const waitForAsyncUtil = () => {
            return ${asyncUtil}(screen.queryByTestId('my-test-id'));
          };

          return { waitForAsyncUtil, ...utils };
        }

        test('destructuring an async function wrapper & handling it later is valid', () => {
          const { user, waitForAsyncUtil } = setup();
          await waitForAsyncUtil();

          const myAlias = waitForAsyncUtil;
          const myOtherAlias = myAlias;
          await myAlias();
          await myOtherAlias();

          const { ...clone } = setup();
          await clone.waitForAsyncUtil();

          const { waitForAsyncUtil: myDestructuredAlias } = setup();
          await myDestructuredAlias();

          const { user, ...rest } = setup();
          await rest.waitForAsyncUtil();

          await setup().waitForAsyncUtil();
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleValidTestCase>((asyncUtil) => ({
			code: `
          import React from 'react';
          import { render, act } from '${testingFramework}';

          const doWithAct = async (timeout) => {
            await act(async () => await ${asyncUtil}(screen.getByTestId('my-test')));
          };

          describe('Component', () => {
            const mock = jest.fn();

            it('test', async () => {
              let Component = () => {
                mock(1);
                return <div />;
              };
              render(<Component />);

              await doWithAct(500);

              const myNumberTestVar = 1;
              const myBooleanTestVar = false;
              const myArrayTestVar = [1, 2];
              const myStringTestVar = 'hello world';
              const myObjectTestVar = { hello: 'world' };

              expect(mock).toHaveBeenCalledWith(myNumberTestVar);
            });
          });
      `,
		})),
	]),
	invalid: SUPPORTED_TESTING_FRAMEWORKS.flatMap((testingFramework) => [
		...ASYNC_UTILS.map<RuleInvalidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util not waited is invalid', () => {
          doSomethingElse();
          ${asyncUtil}(() => getByLabelText('email'));
        });
      `,
			errors: [
				{
					line: 5,
					column: 11,
					messageId: 'awaitAsyncUtil',
					data: { name: asyncUtil },
				},
			],
			output: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util not waited is invalid', async () => {
          doSomethingElse();
          await ${asyncUtil}(() => getByLabelText('email'));
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleInvalidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util not waited is invalid', () => {
          doSomethingElse();
          const el = ${asyncUtil}(() => getByLabelText('email'));
        });
      `,
			errors: [
				{
					line: 5,
					column: 22,
					messageId: 'awaitAsyncUtil',
					data: { name: asyncUtil },
				},
			],
			output: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util not waited is invalid', async () => {
          doSomethingElse();
          const el = await ${asyncUtil}(() => getByLabelText('email'));
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleInvalidTestCase>((asyncUtil) => ({
			code: `
        import * as asyncUtil from '${testingFramework}';
        test('asyncUtil.${asyncUtil} util not handled is invalid', () => {
          doSomethingElse();
          asyncUtil.${asyncUtil}(() => getByLabelText('email'));
        });
      `,
			errors: [
				{
					line: 5,
					column: 21,
					messageId: 'awaitAsyncUtil',
					data: { name: asyncUtil },
				},
			],
			output: `
        import * as asyncUtil from '${testingFramework}';
        test('asyncUtil.${asyncUtil} util not handled is invalid', async () => {
          doSomethingElse();
          await asyncUtil.${asyncUtil}(() => getByLabelText('email'));
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleInvalidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util promise saved not handled is invalid', () => {
          doSomethingElse();
          const aPromise = ${asyncUtil}(() => getByLabelText('email'));
        });
      `,
			errors: [
				{
					line: 5,
					column: 28,
					messageId: 'awaitAsyncUtil',
					data: { name: asyncUtil },
				},
			],
			output: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('${asyncUtil} util promise saved not handled is invalid', async () => {
          doSomethingElse();
          const aPromise = await ${asyncUtil}(() => getByLabelText('email'));
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleInvalidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('several ${asyncUtil} utils not handled are invalid', () => {
          const aPromise = ${asyncUtil}(() => getByLabelText('username'));
          doSomethingElse(aPromise);
          ${asyncUtil}(() => getByLabelText('email'));
        });
      `,
			errors: [
				{
					line: 4,
					column: 28,
					messageId: 'awaitAsyncUtil',
					data: { name: asyncUtil },
				},
				{
					line: 6,
					column: 11,
					messageId: 'awaitAsyncUtil',
					data: { name: asyncUtil },
				},
			],
			output: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('several ${asyncUtil} utils not handled are invalid', async () => {
          const aPromise = ${asyncUtil}(() => getByLabelText('username'));
          doSomethingElse(await aPromise);
          await ${asyncUtil}(() => getByLabelText('email'));
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleInvalidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('unhandled expression that evaluates to promise is invalid', () => {
          const aPromise = ${asyncUtil}(() => getByLabelText('username'));
          doSomethingElse(aPromise);
          ${asyncUtil}(() => getByLabelText('email'));
        });
      `,
			errors: [
				{
					line: 4,
					column: 28,
					messageId: 'awaitAsyncUtil',
					data: { name: asyncUtil },
				},
				{
					line: 6,
					column: 11,
					messageId: 'awaitAsyncUtil',
					data: { name: asyncUtil },
				},
			],
			output: `
        import { ${asyncUtil} } from '${testingFramework}';
        test('unhandled expression that evaluates to promise is invalid', async () => {
          const aPromise = ${asyncUtil}(() => getByLabelText('username'));
          doSomethingElse(await aPromise);
          await ${asyncUtil}(() => getByLabelText('email'));
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleInvalidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil}, render } from '${testingFramework}';

        function waitForSomethingAsync() {
          return ${asyncUtil}(() => somethingAsync())
        }

        test('unhandled promise from function wrapping ${asyncUtil} util is invalid', async () => {
          render()
          waitForSomethingAsync()
        });
      `,
			errors: [
				{
					messageId: 'asyncUtilWrapper',
					line: 10,
					column: 11,
					data: { name: 'waitForSomethingAsync' },
				},
			],
			output: `
        import { ${asyncUtil}, render } from '${testingFramework}';

        function waitForSomethingAsync() {
          return ${asyncUtil}(() => somethingAsync())
        }

        test('unhandled promise from function wrapping ${asyncUtil} util is invalid', async () => {
          render()
          await waitForSomethingAsync()
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleInvalidTestCase>((asyncUtil) => ({
			code: `
		    import { ${asyncUtil}, render } from '${testingFramework}';

		    function waitForSomethingAsync() {
		      return ${asyncUtil}(() => somethingAsync())
		    }

		    test('unhandled promise in variable declaration from function wrapping ${asyncUtil} util is invalid', async () => {
		      render()
		      const result = waitForSomethingAsync()
		      expect(result).toBe('foo')
		    });
		  `,
			errors: [
				{
					messageId: 'asyncUtilWrapper',
					line: 10,
					column: 24,
					data: { name: 'waitForSomethingAsync' },
				},
			],
			output: `
		    import { ${asyncUtil}, render } from '${testingFramework}';

		    function waitForSomethingAsync() {
		      return ${asyncUtil}(() => somethingAsync())
		    }

		    test('unhandled promise in variable declaration from function wrapping ${asyncUtil} util is invalid', async () => {
		      render()
		      const result = waitForSomethingAsync()
		      expect(await result).toBe('foo')
		    });
		  `,
		})),
		...ASYNC_UTILS.map<RuleInvalidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil} } from 'some-other-library'; // rather than ${testingFramework}
        test(
        'aggressive reporting - util "${asyncUtil}" which is not related to testing library is invalid',
        async () => {
          doSomethingElse();
          ${asyncUtil}();
        });
      `,
			errors: [
				{
					line: 7,
					column: 11,
					messageId: 'awaitAsyncUtil',
					data: { name: asyncUtil },
				},
			],
			output: `
        import { ${asyncUtil} } from 'some-other-library'; // rather than ${testingFramework}
        test(
        'aggressive reporting - util "${asyncUtil}" which is not related to testing library is invalid',
        async () => {
          doSomethingElse();
          await ${asyncUtil}();
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleInvalidTestCase>((asyncUtil) => ({
			code: `
        import { ${asyncUtil}, render } from '${testingFramework}';

        function waitForSomethingAsync() {
          return ${asyncUtil}(() => somethingAsync())
        }

        test('unhandled promise from function wrapping ${asyncUtil} util is invalid', async () => {
          render()
          const el = waitForSomethingAsync()
        });
      `,
			errors: [
				{
					messageId: 'asyncUtilWrapper',
					line: 10,
					column: 22,
					data: { name: 'waitForSomethingAsync' },
				},
			],
			output: `
        import { ${asyncUtil}, render } from '${testingFramework}';

        function waitForSomethingAsync() {
          return ${asyncUtil}(() => somethingAsync())
        }

        test('unhandled promise from function wrapping ${asyncUtil} util is invalid', async () => {
          render()
          const el = await waitForSomethingAsync()
        });
      `,
		})),

		...ASYNC_UTILS.map<RuleInvalidTestCase>((asyncUtil) => ({
			code: `
        import * as asyncUtils from 'some-other-library'; // rather than ${testingFramework}
        test(
        'aggressive reporting - util "asyncUtils.${asyncUtil}" which is not related to testing library is invalid',
        async () => {
          doSomethingElse();
          asyncUtils.${asyncUtil}();
        });
      `,
			errors: [
				{
					line: 7,
					column: 22,
					messageId: 'awaitAsyncUtil',
					data: { name: asyncUtil },
				},
			],
			output: `
        import * as asyncUtils from 'some-other-library'; // rather than ${testingFramework}
        test(
        'aggressive reporting - util "asyncUtils.${asyncUtil}" which is not related to testing library is invalid',
        async () => {
          doSomethingElse();
          await asyncUtils.${asyncUtil}();
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleInvalidTestCase>((asyncUtil) => ({
			code: `
				// implicitly using ${testingFramework}
        function setup() {
          const utils = render(<MyComponent />);

          const waitForAsyncUtil = () => {
            return ${asyncUtil}(screen.queryByTestId('my-test-id'));
          };

          return { waitForAsyncUtil, ...utils };
        }

        test('unhandled promise from destructed property of async function wrapper is invalid', () => {
          const { user, waitForAsyncUtil } = setup();
          waitForAsyncUtil();
        });
      `,
			errors: [
				{
					line: 15,
					column: 11,
					messageId: 'asyncUtilWrapper',
					data: { name: 'waitForAsyncUtil' },
				},
			],
			output: `
				// implicitly using ${testingFramework}
        function setup() {
          const utils = render(<MyComponent />);

          const waitForAsyncUtil = () => {
            return ${asyncUtil}(screen.queryByTestId('my-test-id'));
          };

          return { waitForAsyncUtil, ...utils };
        }

        test('unhandled promise from destructed property of async function wrapper is invalid', async () => {
          const { user, waitForAsyncUtil } = setup();
          await waitForAsyncUtil();
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleInvalidTestCase>((asyncUtil) => ({
			code: `
				// implicitly using ${testingFramework}
        function setup() {
          const utils = render(<MyComponent />);

          const waitForAsyncUtil = () => {
            return ${asyncUtil}(screen.queryByTestId('my-test-id'));
          };

          return { waitForAsyncUtil, ...utils };
        }

        test('unhandled promise from destructed property of async function wrapper is invalid', () => {
          const { user, waitForAsyncUtil } = setup();
          const myAlias = waitForAsyncUtil;
          myAlias();
        });
      `,
			errors: [
				{
					line: 16,
					column: 11,
					messageId: 'asyncUtilWrapper',
					data: { name: 'myAlias' },
				},
			],
			output: `
				// implicitly using ${testingFramework}
        function setup() {
          const utils = render(<MyComponent />);

          const waitForAsyncUtil = () => {
            return ${asyncUtil}(screen.queryByTestId('my-test-id'));
          };

          return { waitForAsyncUtil, ...utils };
        }

        test('unhandled promise from destructed property of async function wrapper is invalid', async () => {
          const { user, waitForAsyncUtil } = setup();
          const myAlias = waitForAsyncUtil;
          await myAlias();
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleInvalidTestCase>((asyncUtil) => ({
			code: `
				// implicitly using ${testingFramework}
        function setup() {
          const utils = render(<MyComponent />);

          const waitForAsyncUtil = () => {
            return ${asyncUtil}(screen.queryByTestId('my-test-id'));
          };

          return { waitForAsyncUtil, ...utils };
        }

        test('unhandled promise from destructed property of async function wrapper is invalid', () => {
          const { ...clone } = setup();
          clone.waitForAsyncUtil();
        });
      `,
			errors: [
				{
					line: 15,
					column: 17,
					messageId: 'asyncUtilWrapper',
					data: { name: 'waitForAsyncUtil' },
				},
			],
			output: `
				// implicitly using ${testingFramework}
        function setup() {
          const utils = render(<MyComponent />);

          const waitForAsyncUtil = () => {
            return ${asyncUtil}(screen.queryByTestId('my-test-id'));
          };

          return { waitForAsyncUtil, ...utils };
        }

        test('unhandled promise from destructed property of async function wrapper is invalid', async () => {
          const { ...clone } = setup();
          await clone.waitForAsyncUtil();
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleInvalidTestCase>((asyncUtil) => ({
			code: `
				// implicitly using ${testingFramework}
        function setup() {
          const utils = render(<MyComponent />);

          const waitForAsyncUtil = () => {
            return ${asyncUtil}(screen.queryByTestId('my-test-id'));
          };

          return { waitForAsyncUtil, ...utils };
        }

        test('unhandled promise from destructed property of async function wrapper is invalid', () => {
          const { waitForAsyncUtil: myAlias } = setup();
          myAlias();
        });
      `,
			errors: [
				{
					line: 15,
					column: 11,
					messageId: 'asyncUtilWrapper',
					data: { name: 'myAlias' },
				},
			],
			output: `
				// implicitly using ${testingFramework}
        function setup() {
          const utils = render(<MyComponent />);

          const waitForAsyncUtil = () => {
            return ${asyncUtil}(screen.queryByTestId('my-test-id'));
          };

          return { waitForAsyncUtil, ...utils };
        }

        test('unhandled promise from destructed property of async function wrapper is invalid', async () => {
          const { waitForAsyncUtil: myAlias } = setup();
          await myAlias();
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleInvalidTestCase>((asyncUtil) => ({
			code: `
				// implicitly using ${testingFramework}
        function setup() {
          const utils = render(<MyComponent />);

          const waitForAsyncUtil = () => {
            return ${asyncUtil}(screen.queryByTestId('my-test-id'));
          };

          return { waitForAsyncUtil, ...utils };
        }

        test('unhandled promise from destructed property of async function wrapper is invalid', () => {
          setup().waitForAsyncUtil();
        });
      `,
			errors: [
				{
					line: 14,
					column: 19,
					messageId: 'asyncUtilWrapper',
					data: { name: 'waitForAsyncUtil' },
				},
			],
			output: `
				// implicitly using ${testingFramework}
        function setup() {
          const utils = render(<MyComponent />);

          const waitForAsyncUtil = () => {
            return ${asyncUtil}(screen.queryByTestId('my-test-id'));
          };

          return { waitForAsyncUtil, ...utils };
        }

        test('unhandled promise from destructed property of async function wrapper is invalid', async () => {
          await setup().waitForAsyncUtil();
        });
      `,
		})),
		...ASYNC_UTILS.map<RuleInvalidTestCase>((asyncUtil) => ({
			code: `
				// implicitly using ${testingFramework}
        function setup() {
          const utils = render(<MyComponent />);

          const waitForAsyncUtil = () => {
            return ${asyncUtil}(screen.queryByTestId('my-test-id'));
          };

          return { waitForAsyncUtil, ...utils };
        }

        test('unhandled promise from destructed property of async function wrapper is invalid', () => {
          const myAlias = setup().waitForAsyncUtil;
          myAlias();
        });
      `,
			errors: [
				{
					line: 15,
					column: 11,
					messageId: 'asyncUtilWrapper',
					data: { name: 'myAlias' },
				},
			],
			output: `
				// implicitly using ${testingFramework}
        function setup() {
          const utils = render(<MyComponent />);

          const waitForAsyncUtil = () => {
            return ${asyncUtil}(screen.queryByTestId('my-test-id'));
          };

          return { waitForAsyncUtil, ...utils };
        }

        test('unhandled promise from destructed property of async function wrapper is invalid', async () => {
          const myAlias = setup().waitForAsyncUtil;
          await myAlias();
        });
      `,
		})),
	]),
});
