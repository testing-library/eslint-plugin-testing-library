import rule from '../../src/rules/no-empty-text';
import { createRuleTester } from '../test-utils';

const ruleTester = createRuleTester();
const screenImport = "import { screen } from '@testing-library/dom';";
const errors = [{ messageId: 'noEmptyText' as const }];

ruleTester.run(rule.name, rule, {
	valid: [
		`${screenImport} screen.getByText('Save', { selector: 'button' });`,
		`${screenImport} screen.getByText('');`,
		`${screenImport} screen.getByLabelText('', { exact: true });`,
		`${screenImport} screen.getByRole('', { selector: 'button' });`,
		`${screenImport} screen.queryByText(/^$/, { selector: 'label' });`,
		`${screenImport} screen.findByText('', {}, { selector: 'label' });`,
		`${screenImport} screen.getByText(' ', { selector: 'label' });`,
		`${screenImport} screen.getByText('', { [option]: 'input' });`,
		`${screenImport} screen[getByText]('', { selector: 'label' });`,
		{
			settings: { 'testing-library/utils-module': 'off' },
			code: "other.getByText('', { selector: 'div' });",
		},
	],
	invalid: [
		...['get', 'getAll', 'query', 'queryAll', 'find', 'findAll'].flatMap(
			(variant) =>
				['ByText', 'ByLabelText'].map((suffix) => ({
					code: `${screenImport} screen.${variant}${suffix}('', { selector: 'input' });`,
					errors,
				}))
		),
		{
			code: "import { within } from '@testing-library/dom'; within(form).queryByLabelText('', { 'selector': 'input' });",
			errors,
		},
		{
			code: "import { findByText } from '@testing-library/dom'; findByText(container, '', { selector: 'label' }, { timeout: 500 });",
			errors,
		},
		{
			code: `${screenImport} const selector = 'label'; screen.findByText(\`\`, { selector }, { timeout: 10 });`,
			errors,
		},
	],
});
