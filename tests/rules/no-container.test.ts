import rule from '../../src/rules/no-container';
import { createRuleTester } from '../test-utils';

const ruleTester = createRuleTester();

const SUPPORTED_TESTING_FRAMEWORKS = [
	'@testing-library/angular',
	'@testing-library/react',
	'@testing-library/vue',
	'@marko/testing-library',
];

ruleTester.run(rule.name, rule, {
	valid: [
		{
			code: `
            let { container } = render(<Greeting />);
            container = getUnrelatedObject();
            expect(container.innerHTML).toBeDefined();
        `,
		},
		{
			code: `
              const { container } = render(<Greeting />);
              function read(container) { return container.innerHTML; }
              expect(container).toBeDefined();
            `,
		},
		{
			code: `
        render(<Example />);
        screen.getByRole('button', {name: /click me/i});
      `,
		},
		{
			code: `
        function getExampleDOM() {
          const container = document.createElement('div');
          container.innerHTML = \`
            <label for="username">Username</label>
            <input id="username" />
            <button>Print Username</button>
          \`;
          const button = container.querySelector('button');

          button.addEventListener('click', () => console.log('clicked'));
          return container;
      }

      const exampleDOM = getExampleDOM();
      screen.getByText(exampleDOM, 'Print Username').click();
      `,
		},
		...SUPPORTED_TESTING_FRAMEWORKS.map(
			(testingFramework) =>
				({
					settings: { 'testing-library/utils-module': 'test-utils' },
					code: `
          import { render as renamed } from '${testingFramework}'
          import { render } from 'somewhere-else'
          const { container } = render(<Example />);
          const button = container.querySelector('.btn-primary');
        `,
				}) as const
		),
		{
			settings: {
				'testing-library/custom-renders': ['customRender', 'renderWithRedux'],
			},
			code: `
        import { otherRender } from 'somewhere-else'
        const { container } = otherRender(<Example />);
        const button = container.querySelector('.btn-primary');
      `,
		},
	],
	invalid: [
		...[
			"const { container } = render(<Greeting />); expect(container.innerHTML).toContain('Hello');",
			"expect(render(<Greeting />).container.innerHTML).toContain('Hello');",
			"const view = render(<Greeting />); expect(view.container.innerHTML).toContain('Hello');",
			'const { container: root } = render(<Greeting />); expect(root.firstChild).toBeDefined();',
			'const { container: { firstChild } } = render(<Greeting />); expect(firstChild).toBeDefined();',
			'const { container } = render(<Greeting />); const { innerHTML } = container;',
			"const view = render(<Greeting />); expect(view['container'].innerHTML).toBeDefined();",
		].map((code) => ({
			code,
			errors: [{ messageId: 'noContainer' as const }],
		})),
		{
			code: `
        const { container } = render(<Example />);
        const button = container.querySelector('.btn-primary');
      `,
			errors: [
				{
					line: 3,
					column: 24,
					messageId: 'noContainer',
				},
			],
		},
		{
			settings: { 'testing-library/utils-module': 'test-utils' },
			code: `
        import { render } from 'test-utils'
        const { container } = render(<Example />);
        const button = container.querySelector('.btn-primary');
      `,
			errors: [
				{
					line: 4,
					column: 24,
					messageId: 'noContainer',
				},
			],
		},
		...SUPPORTED_TESTING_FRAMEWORKS.map(
			(testingFramework) =>
				({
					settings: { 'testing-library/utils-module': 'test-utils' },
					code: `
        import { render as testingRender } from '${testingFramework}'
        const { container: renamed } = testingRender(<Example />);
        const button = renamed.querySelector('.btn-primary');
      `,
					errors: [
						{
							line: 4,
							column: 24,
							messageId: 'noContainer',
						},
					],
				}) as const
		),
		...SUPPORTED_TESTING_FRAMEWORKS.map(
			(testingFramework) =>
				({
					settings: { 'testing-library/utils-module': 'test-utils' },
					code: `
        import { render } from '${testingFramework}'

        const setup = () => render(<Example />)

        const { container } = setup()
        const button = container.querySelector('.btn-primary');
      `,
					errors: [
						{
							line: 7,
							column: 24,
							messageId: 'noContainer',
						},
					],
				}) as const
		),
		{
			code: `
        const { container } = render(<Example />);
        container.querySelector();
      `,
			errors: [
				{
					line: 3,
					column: 9,
					messageId: 'noContainer',
				},
			],
		},
		{
			code: `
        const { container: alias } = render(<Example />);
        alias.querySelector();
      `,
			errors: [
				{
					line: 3,
					column: 9,
					messageId: 'noContainer',
				},
			],
		},
		{
			code: `
        const view = render(<Example />);
        const button = view.container.querySelector('.btn-primary');
      `,
			errors: [
				{
					line: 3,
					column: 29,
					messageId: 'noContainer',
				},
			],
		},
		{
			code: `
        const { container: { querySelector } } = render(<Example />);
        querySelector('foo');
      `,
			errors: [
				{
					line: 2,
					column: 30,
					messageId: 'noContainer',
				},
			],
		},
		...SUPPORTED_TESTING_FRAMEWORKS.map(
			(testingFramework) =>
				({
					settings: { 'testing-library/utils-module': 'test-utils' },
					code: `
        import { render } from '${testingFramework}'
        const { container: { querySelector } } = render(<Example />);
        querySelector('foo');
      `,
					errors: [
						{
							line: 3,
							column: 30,
							messageId: 'noContainer',
						},
					],
				}) as const
		),
		{
			settings: {
				'testing-library/custom-renders': ['customRender', 'renderWithRedux'],
			},
			code: `
        const { container } = renderWithRedux(<Example />);
        container.querySelector();
      `,
			errors: [
				{
					line: 3,
					column: 9,
					messageId: 'noContainer',
				},
			],
		},
	],
});
