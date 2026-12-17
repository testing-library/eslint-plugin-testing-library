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
        import { screen, within } from '@testing-library/react'
        const getDialog = () => {
          const dialog = screen.getByRole('dialog')
          const dialogContext = within(dialog)
          return { dialog, dialogContext }
        }
        test('finds Save inside the dialog', () => {
          const { dialogContext: modal } = getDialog()
          modal.getByRole('button', { name: 'Save' })
        })
      `,
		},
		{
			code: `
        import { screen, within } from '@testing-library/react'
        const getDialog = async () => ({ queries: within(await screen.findByRole('dialog')) })
        test('finds a button in the loaded dialog', async () => {
          const { queries: modal } = await getDialog()
          modal.getByRole('button')
        })
      `,
		},
		{
			code: `
        import { screen, within } from '@testing-library/react'
        const { dialogContext } = getDialog()
        dialogContext.getByText('Save')
        function getDialog() {
          return { dialogContext: within(screen.getByRole('dialog')) }
        }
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
        import { render, within } from '@testing-library/react'
        const setup = () => ({ queries: within(dialog), ...overrides })
        const { queries } = setup()
        queries.getByRole('button')
      `,
			errors: [
				{
					messageId: 'preferScreenQueries',
					line: 5,
					column: 17,
					data: { name: 'getByRole' },
				},
			],
		},
		{
			code: `
        const getDialog = () => ({ queries: within(dialog), page: render(ui) })
        const { queries: modal, page } = getDialog()
        modal.getByRole('button')
        page.getByRole('button')
        function otherTest() {
          const modal = render(ui)
          modal.getByRole('button')
        }
      `,
			errors: [
				{
					messageId: 'preferScreenQueries',
					line: 5,
					column: 14,
					data: { name: 'getByRole' },
				},
				{
					messageId: 'preferScreenQueries',
					line: 8,
					column: 17,
					data: { name: 'getByRole' },
				},
			],
		},
		{
			code: `
        function setup() {
          if (usePage) return { queries: render(ui) }
          return { queries: within(dialog) }
        }
        const { queries } = setup()
        queries.getByRole('button')
      `,
			errors: [
				{
					messageId: 'preferScreenQueries',
					line: 7,
					column: 17,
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
