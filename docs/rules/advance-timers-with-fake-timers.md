# testing-library/advance-timers-with-fake-timers

📝 Require `advanceTimers` in `userEvent.setup()` with Jest fake timers.

<!-- end auto-generated rule header -->

## Rule Details

`user-event` waits for a timer between some interactions, even with the default
delay of zero. When Jest controls that timer, awaiting the interaction can leave
the test waiting until it times out. Pass `jest.advanceTimersByTime` to
`userEvent.setup()` so that `user-event` can advance Jest's clock.

This opt-in rule reports calls to `userEvent.setup()` missing `advanceTimers`
after `jest.useFakeTimers()`. It also checks tests that inherit fake timers from
`beforeAll` and `beforeEach` hooks, including hooks in enclosing `describe` blocks.

## Examples

Examples of **incorrect** code for this rule:

```js
import userEvent from '@testing-library/user-event';

test('types a name', async () => {
	jest.useFakeTimers();
	const user = userEvent.setup();
	await user.type(input, 'Alex');
});
```

Examples of **correct** code for this rule:

```js
import userEvent from '@testing-library/user-event';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('types a name', async () => {
	const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
	await user.type(input, 'Alex');
});

test('uses real timers', async () => {
	jest.useRealTimers();
	const user = userEvent.setup();
	await user.click(button);
});
```

## Limitations

The rule checks explicit Jest timer calls and direct `userEvent.setup()` calls in
the same file. It does not trace helper calls, infer timer settings from Jest
configuration, or check direct interactions such as `userEvent.click()`. It skips
uncertain cases such as conditional timer switches and options passed as a
variable or spread.

Jest clocks that advance automatically or leave `setTimeout` real do not need
this callback. A literal `delay: null` also bypasses the wait, but
[Testing Library recommends using `advanceTimers`](https://testing-library.com/docs/user-event/options/#advancetimers)
instead of disabling the delay.
