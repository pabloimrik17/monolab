# @m0n0lab/react-hooks

[![npm version](https://img.shields.io/npm/v/@m0n0lab/react-hooks.svg)](https://www.npmjs.com/package/@m0n0lab/react-hooks)
[![react-hooks coverage](https://codecov.io/gh/pabloimrik17/monolab/badge.svg?flag=react-hooks)](https://codecov.io/gh/pabloimrik17/monolab?flag=react-hooks)
[![react-hooks bundle](https://codecov.io/gh/pabloimrik17/monolab/graph/bundle/react-hooks/badge.svg)](https://codecov.io/gh/pabloimrik17/monolab/bundle/react-hooks)

A collection of React lifecycle hooks for functional components. Simplify your React development with clean, reusable, well-tested, and type-safe hooks.

## Features

- 🚀 Production ready
- 📘 Well documented

## Installation

### npm

```bash
npm install @m0n0lab/react-hooks
```

### pnpm

```bash
pnpm add @m0n0lab/react-hooks
```

## Usage

```typescript
import { useMount, useUnmount } from "@m0n0lab/react-hooks";

function MyComponent() {
    useMount(() => {
        console.log("Component mounted");
    });

    useUnmount(() => {
        console.log("Component will unmount");
    });

    return <div>Hello World</div>;
}
```

## API

### `useMount(onMount: () => Promise<void> | void): void`

Runs the callback once, after the component mounts. If it throws or rejects, the error is logged with `console.error`.

### `useUnmount(onUnmount: () => Promise<void> | void): void`

Runs the callback once, when the component unmounts. A returned promise is not awaited. It is the callback of the first render, so it reads that render's props and state; read later values through a ref.

### Deprecated names

`useDidMount` and `useWillUnmount` are the former names of `useMount` and `useUnmount`, and work the same way. They are removed in the next major version.

## License

MIT
