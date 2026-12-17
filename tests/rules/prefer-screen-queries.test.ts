import rule from '../../src/rules/prefer-screen-queries';
import {
	ALL_QUERIES_COMBINATIONS,
	ALL_QUERIES_VARIANTS,
	combineQueries,
} from '../../src/utils';
import { createRuleTester } from '../test-utils';

const ruleTester = createRuleTester();

const SUPPORTED_TESTING_FRAMEWORKS = [
	'@testing-library/dom',
	'@testing-library/angular',
	'@testing-library/react',
	'@testing-library/vue',
	'@marko/testing-library',
];

const CUSTOM_QUERY_COMBINATIONS = combineQueries(ALL_QUERIES_VARIANTS, [
	'ByIcon',
]);

ruleTester.run(rule.name, rule, {
	valid: [
		{
			code: `
        import { render, within } from '@testing-library/react'
        const renderDialog = () => ({ ...render(ui), ...within(dialog) })
        const { getByText = fallback } = renderDialog()
        getByText('Save')
      `,
		},
		{
			code: `
        import { render } from '@testing-library/react'
        const setup = () => ({ ...render(ui, { baseElement: dialog }) })
        const { getByText } = setup()
        getByText('Save')
      `,
		},
		{
			code: `
        import { render } from '@testing-library/react'
        function setup() {
          if (useCustomQueries) return customQueries
          return { ...render(ui) }
        }
        const { getByText } = setup()
        getByText('Save')
      `,
		},
		{
			code: `const baz = () => 'foo'`,
		},
		...ALL_QUERIES_COMBINATIONS.map((queryMethod) => ({
			code: `screen.${queryMethod}()`,
		})),
		{
			code: `otherFunctionShouldNotThrow()`,
		},
		{
			code: `component.otherFunctionShouldNotThrow()`,
		},
		...ALL_QUERIES_COMBINATIONS.map((queryMethod) => ({
			code: `within(component).${queryMethod}()`,
		})),
		...ALL_QUERIES_COMBINATIONS.map((queryMethod) => ({
			code: `within(screen.${queryMethod}()).${queryMethod}()`,
		})),
		...ALL_QUERIES_COMBINATIONS.map((queryMethod) => ({
			code: `
        const { ${queryMethod} } = within(screen.getByText('foo'))
        ${queryMethod}(baz)
      `,
		})),
		...ALL_QUERIES_COMBINATIONS.map((queryMethod) => ({
			code: `
        const myWithinVariable = within(foo)
        myWithinVariable.${queryMethod}('baz')
      `,
		})),
		...SUPPORTED_TESTING_FRAMEWORKS.flatMap((testingFramework) => [
			...CUSTOM_QUERY_COMBINATIONS.map((query) => ({
				code: `
          import { render } from '${testingFramework}'
          import { ${query} } from 'custom-queries'

          test("imported custom queries, since they can't be used through screen", () => {
            render(foo)
            ${query}('bar')
          })
        `,
			})),
			...CUSTOM_QUERY_COMBINATIONS.map((query) => ({
				code: `
          import { render } from '${testingFramework}'

          test("render-returned custom queries, since they can't be used through screen", () => {
            const { ${query} } = render(foo)
            ${query}('bar')
          })
        `,
			})),
			...CUSTOM_QUERY_COMBINATIONS.map((query) => ({
				settings: {
					'testing-library/custom-queries': [query, 'ByComplexText'],
				},
				code: `
          import { render } from '${testingFramework}'

          test("custom queries + custom-queries setting, since they can't be used through screen", () => {
            const { ${query} } = render(foo)
            ${query}('bar')
          })
        `,
			})),
			{
				code: `
          import { screen as rtlScreen } from '${testingFramework}'

          test("test", () => {
            rtlScreen.getByText('hoge');
          })
        `,
			},
		]),
		{
			code: `
        const screen = render(baz);
        screen.container.querySelector('foo');
      `,
		},
		{
			code: `
        const screen = render(baz);
        screen.baseElement.querySelector('foo');
      `,
		},
		{
			code: `
        const { rerender } = render(baz);
        rerender();
      `,
		},
		{
			code: `
        const utils = render(baz);
        utils.rerender();
      `,
		},
		{
			code: `
        const utils = render(baz);
        utils.asFragment();
      `,
		},
		{
			code: `
        const { asFragment } = render(baz);
        asFragment();
      `,
		},
		{
			code: `
        const { unmount } = render(baz);
        unmount();
      `,
		},
		{
			code: `
        const utils = render(baz);
        utils.unmount();
      `,
		},
		{
			settings: { 'testing-library/utils-module': 'test-utils' },
			code: `
				import { screen as rtlScreen } from 'test-utils'

				test("test", () => {
					rtlScreen.getByText('hoge');
				})
			`,
		},
		...ALL_QUERIES_COMBINATIONS.map((queryMethod: string) => ({
			code: `
        const { ${queryMethod} } = render(baz, { baseElement: treeA })
        expect(${queryMethod}(baz)).toBeDefined()
      `,
		})),
		...ALL_QUERIES_COMBINATIONS.map((queryMethod: string) => ({
			code: `
        const { ${queryMethod}: aliasMethod } = render(baz, { baseElement: treeA })
        expect(aliasMethod(baz)).toBeDefined()
      `,
		})),
		...ALL_QUERIES_COMBINATIONS.map((queryMethod: string) => ({
			code: `
        const { ${queryMethod} } = render(baz, { container: treeA })
        expect(${queryMethod}(baz)).toBeDefined()
      `,
		})),
		...ALL_QUERIES_COMBINATIONS.map((queryMethod: string) => ({
			code: `
        const { ${queryMethod}: aliasMethod } = render(baz, { container: treeA })
        expect(aliasMethod(baz)).toBeDefined()
      `,
		})),
		...ALL_QUERIES_COMBINATIONS.map((queryMethod: string) => ({
			code: `
        const { ${queryMethod} } = render(baz, { baseElement: treeB, container: treeA })
        expect(${queryMethod}(baz)).toBeDefined()
      `,
		})),
		...ALL_QUERIES_COMBINATIONS.map((queryMethod: string) => ({
			code: `
        const { ${queryMethod}: aliasMethod } = render(baz, { baseElement: treeB, container: treeA })
        expect(aliasMethod(baz)).toBeDefined()
      `,
		})),
		...ALL_QUERIES_COMBINATIONS.map((queryMethod: string) => ({
			code: `
        render(foo, { baseElement: treeA }).${queryMethod}()
      `,
		})),
		...ALL_QUERIES_COMBINATIONS.map((queryMethod) => ({
			settings: { 'testing-library/utils-module': 'test-utils' },
			code: `
        import { render as testUtilRender } from 'test-utils'
        import { render } from 'somewhere-else'
        const { ${queryMethod} } = render(foo)
        ${queryMethod}()`,
		})),
		...ALL_QUERIES_COMBINATIONS.map((queryMethod) => ({
			settings: {
				'testing-library/custom-renders': ['customRender'],
			},
			code: `
        import { anotherRender } from 'whatever'
        const { ${queryMethod} } = anotherRender(foo)
        ${queryMethod}()`,
		})),
	],

	invalid: [
		{
			code: `
        import { render } from 'firefox-profiler/test/fixtures/testing-library'
        function setup() {
          const result = render(ui)
          return { ...result, getState }
        }
        it('awaits the helper', async () => {
          const { getByText } = await setup()
          getByText('foo')
        })
        it('calls the helper directly', () => {
          const { getState, getByText } = setup()
          getState()
          getByText('foo')
        })
      `,
			errors: [
				{
					messageId: 'preferScreenQueries',
					line: 9,
					column: 11,
					data: { name: 'getByText' },
				},
				{
					messageId: 'preferScreenQueries',
					line: 14,
					column: 11,
					data: { name: 'getByText' },
				},
			],
		},
		{
			code: `
        import { render, within } from '@testing-library/react'
        function setup() {
          return { ...render(ui), getByText: within(dialog).getByText }
        }
        const { getByText, getByRole } = setup()
        getByText('Save')
        getByRole('button')
      `,
			errors: [
				{
					messageId: 'preferScreenQueries',
					line: 8,
					column: 9,
					data: { name: 'getByRole' },
				},
			],
		},
		...ALL_QUERIES_COMBINATIONS.map(
			(queryMethod) =>
				({
					code: `
        const { ${queryMethod} } = render(foo)
        ${queryMethod}()`,
					errors: [
						{
							messageId: 'preferScreenQueries',
							data: {
								name: queryMethod,
							},
						},
					],
				}) as const
		),
		...ALL_QUERIES_COMBINATIONS.map(
			(queryMethod) =>
				({
					settings: { 'testing-library/utils-module': 'test-utils' },
					code: `
        import { render } from 'test-utils'
        const { ${queryMethod} } = render(foo)
        ${queryMethod}()`,
					errors: [
						{
							line: 4,
							column: 9,
							messageId: 'preferScreenQueries',
							data: {
								name: queryMethod,
							},
						},
					],
				}) as const
		),

		...ALL_QUERIES_COMBINATIONS.map(
			(queryMethod) =>
				({
					settings: {
						'testing-library/custom-renders': ['customRender'],
					},
					code: `
        import { customRender } from 'whatever'
        const { ${queryMethod} } = customRender(foo)
        ${queryMethod}()`,
					errors: [
						{
							line: 4,
							column: 9,
							messageId: 'preferScreenQueries',
							data: {
								name: queryMethod,
							},
						},
					],
				}) as const
		),
		...SUPPORTED_TESTING_FRAMEWORKS.flatMap((testingFramework) =>
			ALL_QUERIES_COMBINATIONS.map(
				(queryMethod) =>
					({
						settings: { 'testing-library/utils-module': 'test-utils' },
						code: `
        import { render as testingLibraryRender} from '${testingFramework}'
        const { ${queryMethod} } = testingLibraryRender(foo)
        ${queryMethod}()`,
						errors: [
							{
								line: 4,
								column: 9,
								messageId: 'preferScreenQueries',
								data: {
									name: queryMethod,
								},
							},
						],
					}) as const
			)
		),
		...ALL_QUERIES_COMBINATIONS.map(
			(queryMethod) =>
				({
					code: `render().${queryMethod}()`,
					errors: [
						{
							messageId: 'preferScreenQueries',
							data: {
								name: queryMethod,
							},
						},
					],
				}) as const
		),
		...ALL_QUERIES_COMBINATIONS.map(
			(queryMethod) =>
				({
					code: `render(foo, { hydrate: true }).${queryMethod}()`,
					errors: [
						{
							messageId: 'preferScreenQueries',
							data: {
								name: queryMethod,
							},
						},
					],
				}) as const
		),
		...ALL_QUERIES_COMBINATIONS.map(
			(queryMethod) =>
				({
					code: `component.${queryMethod}()`,
					errors: [
						{
							messageId: 'preferScreenQueries',
							data: {
								name: queryMethod,
							},
						},
					],
				}) as const
		),
		...ALL_QUERIES_COMBINATIONS.map(
			(queryMethod) =>
				({
					code: `
        const { ${queryMethod} } = render()
        ${queryMethod}(baz)
      `,
					errors: [
						{
							messageId: 'preferScreenQueries',
							data: {
								name: queryMethod,
							},
						},
					],
				}) as const
		),
		...ALL_QUERIES_COMBINATIONS.map(
			(queryMethod) =>
				({
					code: `
        const myRenderVariable = render()
        myRenderVariable.${queryMethod}(baz)
      `,
					errors: [
						{
							messageId: 'preferScreenQueries',
							data: {
								name: queryMethod,
							},
						},
					],
				}) as const
		),
		...ALL_QUERIES_COMBINATIONS.map(
			(queryMethod) =>
				({
					code: `
        const [myVariable] = render()
        myVariable.${queryMethod}(baz)
      `,
					errors: [
						{
							messageId: 'preferScreenQueries',
							data: {
								name: queryMethod,
							},
						},
					],
				}) as const
		),
		...ALL_QUERIES_COMBINATIONS.map(
			(queryMethod) =>
				({
					code: `
        const { ${queryMethod} } = render(baz, { hydrate: true })
        ${queryMethod}(baz)
      `,
					errors: [
						{
							messageId: 'preferScreenQueries',
							data: {
								name: queryMethod,
							},
						},
					],
				}) as const
		),
		...ALL_QUERIES_COMBINATIONS.map(
			(queryMethod) =>
				({
					code: `
        const [myVariable] = within()
        myVariable.${queryMethod}(baz)
      `,
					errors: [
						{
							messageId: 'preferScreenQueries',
							data: {
								name: queryMethod,
							},
						},
					],
				}) as const
		),
		...SUPPORTED_TESTING_FRAMEWORKS.flatMap((testingFramework) => [
			{
				code: ` // issue #367 - example A
      import { render } from '${testingFramework}';

      function setup() {
        return render(<div />);
      }

      it('foo', async () => {
        const { getByText } = await setup();
        expect(getByText('foo')).toBeInTheDocument();
      });

      it('bar', () => {
        const { getByText } = setup();
        expect(getByText('foo')).toBeInTheDocument();
      });
      `,
				errors: [
					{
						messageId: 'preferScreenQueries',
						line: 10,
						column: 16,
						data: {
							name: 'getByText',
						},
					},
					{
						messageId: 'preferScreenQueries',
						line: 15,
						column: 16,
						data: {
							name: 'getByText',
						},
					},
				],
			} as const,
			{
				code: ` // issue #367 - example B
      import { render } from '${testingFramework}';

      function setup() {
        return render(<div />);
      }

      it('foo', () => {
        const { getByText } = setup();
        expect(getByText('foo')).toBeInTheDocument();
      });

      it('bar', () => {
        const results = setup();
        const { getByText } = results;
        expect(getByText('foo')).toBe('foo');
      });
      `,
				errors: [
					{
						messageId: 'preferScreenQueries',
						line: 10,
						column: 16,
						data: {
							name: 'getByText',
						},
					},
					{
						messageId: 'preferScreenQueries',
						line: 16,
						column: 16,
						data: {
							name: 'getByText',
						},
					},
				],
			} as const,
		]),
	],
});
