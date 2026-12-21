# testing-library/no-empty-text

📝 Disallow empty text matchers paired with a CSS selector.

<!-- end auto-generated rule header -->

## Rule Details

An empty text matcher paired with a CSS selector can find a Save icon even when its button has no accessible name. Querying for a button named “Save” makes that missing name a test failure.

The rule checks `get`, `query`, and `find` queries by text or label text, including their `All` variants. It reports an empty string when the query options explicitly include a `selector` property.

Examples of **incorrect** code for this rule:

```js
screen.getByText('', { selector: '[data-icon-name="save"]' });
within(form).queryByLabelText('', { selector: 'input' });
```

Examples of **correct** code for this rule:

```js
screen.getByRole('button', { name: 'Save' });
within(form).queryByLabelText('Email', { selector: 'input' });
```
