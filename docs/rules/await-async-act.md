# testing-library/await-async-act

📝 Require `await` and an async callback when using React’s `act`.

<!-- end auto-generated rule header -->

React may schedule updates that the synchronous form of `act` does not flush before the next assertion. [React recommends awaiting `act` and passing an async callback](https://react.dev/reference/react/act#await-act-async-actfn).

## Rule Details

To enable the rule, add this entry to the `rules` object in your ESLint configuration.

```json
{
	"testing-library/await-async-act": "error"
}
```

The rule checks calls to `act` imported from `@testing-library/react`, `react`, `react-dom/test-utils`, or a [custom test utility module](../../README.md#testing-libraryutils-module). It recognizes aliases and namespace imports.

Each call must be awaited directly. For inline arrow functions and function expressions, the callback must also be `async`. When you pass a callback by reference, the rule only checks for `await`.

### Incorrect

```js
import { act } from '@testing-library/react';

test('updates the counter', async () => {
	act(() => increment());
	await act(() => increment());
	act(async () => increment());
});
```

### Correct

```js
import { act } from '@testing-library/react';

test('updates the counter', async () => {
	await act(async () => increment());
});
```

```js
import { act as flush } from 'react';

test('updates the counter', async () => {
	await flush(async function () {
		increment();
	});
});
```

See also [`no-unnecessary-act`](./no-unnecessary-act.md) for cases where Testing Library already wraps an operation in `act`.
