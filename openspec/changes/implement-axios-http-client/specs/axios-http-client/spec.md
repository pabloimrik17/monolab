## ADDED Requirements

### Requirement: Axios Adapter Core Implementation

The axios adapter MUST implement the `HttpClient` interface with full type safety.

#### Scenario: GET request with type inference

- **WHEN** `client.get<User>('/users/1')` resolves
- **THEN** `response.data` is typed as `User` and holds the user the server returned

```typescript
import { createHttpClient } from '@m0n0lab/http-client'

interface User {
  id: number
  name: string
}

const client = createHttpClient()
const response = await client.get<User>('/users/1')

// THEN response.data is typed as User
expect(response.data.id).toBe(1)
expect(response.data.name).toBe('John')
```

#### Scenario: POST request with request body

- **WHEN** `client.post<User, typeof newUser>('/users', newUser)` resolves
- **THEN** the response includes the created user, with its `id` and the name that was sent

```typescript
const newUser = { name: 'Jane', email: 'jane@example.com' }
const response = await client.post<User, typeof newUser>('/users', newUser)

// THEN response includes created user
expect(response.data.id).toBeDefined()
expect(response.data.name).toBe('Jane')
```

#### Scenario: Request with custom headers and timeout

- **WHEN** a GET request is made with `headers`, `timeout` and `params`
- **THEN** axios receives that configuration and the response status is 200

```typescript
const response = await client.get('/api/data', {
  headers: { 'X-Custom': 'value' },
  timeout: 3000,
  params: { page: 1, limit: 10 }
})

// THEN axios receives the configuration
expect(response.status).toBe(200)
```

#### Scenario: All HTTP methods are supported

- **WHEN** `get`, `post`, `put`, `patch`, `delete`, `head` and `options` are called on the client
- **THEN** all methods execute successfully

```typescript
await client.get('/resource')
await client.post('/resource', { data: 'value' })
await client.put('/resource/1', { data: 'updated' })
await client.patch('/resource/1', { data: 'partial' })
await client.delete('/resource/1')
await client.head('/resource')
await client.options('/resource')

// THEN all methods execute successfully
```

### Requirement: Request/Response Interceptor System

The adapter MUST support interceptors following the contract onFulfilled/onRejected pattern.

#### Scenario: Add request interceptor for authentication

- **WHEN** a request interceptor whose `onFulfilled` sets the `Authorization` header is added and a request is made
- **THEN** the request includes the `Authorization` header

```typescript
client.addRequestInterceptor({
  onFulfilled: (config) => {
    config.headers['Authorization'] = 'Bearer token'
    return config
  }
})

const response = await client.get('/protected')

// THEN request includes Authorization header
expect(response.config.headers['Authorization']).toBe('Bearer token')
```

#### Scenario: Add response interceptor for logging

- **WHEN** a response interceptor whose `onFulfilled` logs the status is added and a request succeeds with 200
- **THEN** the interceptor was called and logged `Response: 200`

```typescript
const logs: string[] = []

client.addResponseInterceptor({
  onFulfilled: (response) => {
    logs.push(`Response: ${response.status}`)
    return response
  }
})

await client.get('/users')

// THEN interceptor was called
expect(logs).toContain('Response: 200')
```

#### Scenario: Response interceptor error recovery

- **WHEN** a request fails with 404 and a response interceptor's `onRejected` returns a response with `data: null` and status 200
- **THEN** the error is recovered: the request resolves with that response

```typescript
client.addResponseInterceptor({
  onRejected: (error) => {
    if (error.response?.status === 404) {
      return { data: null, status: 200 }  // Convert 404 to success
    }
    throw error
  }
})

const response = await client.get('/nonexistent')

// THEN error was recovered
expect(response.data).toBeNull()
expect(response.status).toBe(200)
```

#### Scenario: Multiple interceptors execute in order

- **WHEN** two request interceptors are added and a request is made
- **THEN** the interceptors execute in registration order

```typescript
const order: number[] = []

client.addRequestInterceptor({
  onFulfilled: (config) => {
    order.push(1)
    return config
  }
})

client.addRequestInterceptor({
  onFulfilled: (config) => {
    order.push(2)
    return config
  }
})

await client.get('/test')

// THEN interceptors executed in registration order
expect(order).toEqual([1, 2])
```

### Requirement: Retry Policy Implementation

The adapter MUST implement automatic retry with configurable strategies.

#### Scenario: Exponential backoff retry strategy

- **WHEN** a client with `maxAttempts: 3`, the `exponential` strategy and `baseDelay: 100` requests a resource whose first two calls fail
- **THEN** the request is retried 2 times and succeeds on the 3rd attempt with status 200

```typescript
const client = createHttpClient({
  retry: {
    maxAttempts: 3,
    strategy: 'exponential',
    baseDelay: 100
  }
})

// Mock: First two calls fail, third succeeds
mockAxios.onGet('/flaky').replyOnce(500).onGet('/flaky').replyOnce(500).onGet('/flaky').reply(200)

const response = await client.get('/flaky')

// THEN retried 2 times and succeeded on 3rd attempt
expect(mockAxios.history.get).toHaveLength(3)
expect(response.status).toBe(200)
```

#### Scenario: Linear retry strategy

- **WHEN** a client retries with `maxAttempts: 3`, the `linear` strategy and `baseDelay: 100`
- **THEN** the delays are 100ms and 200ms

```typescript
const client = createHttpClient({
  retry: {
    maxAttempts: 3,
    strategy: 'linear',
    baseDelay: 100
  }
})

// THEN delays are: 100ms, 200ms
// (exponential would be 100ms, 200ms, 400ms)
```

#### Scenario: Fixed delay retry strategy

- **WHEN** a client retries with `maxAttempts: 3`, the `fixed` strategy and `baseDelay: 100`
- **THEN** all delays are 100ms

```typescript
const client = createHttpClient({
  retry: {
    maxAttempts: 3,
    strategy: 'fixed',
    baseDelay: 100
  }
})

// THEN all delays are 100ms
```

#### Scenario: Retry only on safe HTTP methods

- **WHEN** a client with `maxAttempts: 3` makes a GET and a POST request and both fail with a network error
- **THEN** the GET request is tried 3 times and the POST request only once, and both reject

```typescript
const client = createHttpClient({
  retry: { maxAttempts: 3 }
})

mockAxios.onGet('/resource').networkError()
mockAxios.onPost('/resource').networkError()

await expect(client.get('/resource')).rejects.toThrow()  // Retried
await expect(client.post('/resource', {})).rejects.toThrow()  // NOT retried

// THEN GET retried 3 times, POST only tried once
expect(mockAxios.history.get).toHaveLength(3)
expect(mockAxios.history.post).toHaveLength(1)
```

#### Scenario: Custom retry condition

- **WHEN** `shouldRetry` accepts only errors with status 503 and a request gets 503 and then 200
- **THEN** the request is retried on the 503 and succeeds with status 200

```typescript
const client = createHttpClient({
  retry: {
    maxAttempts: 3,
    shouldRetry: (error) => error.response?.status === 503
  }
})

mockAxios.onGet('/service').reply(503).onGet('/service').reply(200)

const response = await client.get('/service')

// THEN retried on 503 and succeeded
expect(response.status).toBe(200)
```

#### Scenario: Retry lifecycle hooks

- **WHEN** a client with `onBeforeRetry`, `onAfterRetry` and `onRetryExhausted` hooks retries a request
- **THEN** the hooks are called: `onBeforeRetry` with the attempt and the delay, `onAfterRetry` with the attempt and the response, and, when the retries are exhausted, `onRetryExhausted` with the error

```typescript
const events: string[] = []

const client = createHttpClient({
  retry: {
    maxAttempts: 3,
    onBeforeRetry: (attempt, delay) => {
      events.push(`beforeRetry-${attempt}-${delay}`)
    },
    onAfterRetry: (attempt, response) => {
      events.push(`afterRetry-${attempt}`)
    },
    onRetryExhausted: (error) => {
      events.push('exhausted')
    }
  }
})

// THEN hooks are called appropriately
```

### Requirement: Request Deduplication

The adapter MUST prevent concurrent identical requests from executing multiple times.

#### Scenario: Concurrent identical GET requests deduplicated

- **WHEN** a client with `deduplicate: true` makes three identical GET requests at the same time
- **THEN** only one actual request is made and the three calls get the same response

```typescript
const client = createHttpClient({ deduplicate: true })

mockAxios.onGet('/users').reply(200, { data: 'users' })

const [response1, response2, response3] = await Promise.all([
  client.get('/users'),
  client.get('/users'),
  client.get('/users')
])

// THEN only one actual request made
expect(mockAxios.history.get).toHaveLength(1)
expect(response1).toBe(response2)  // Same promise result
expect(response2).toBe(response3)
```

#### Scenario: Different requests are not deduplicated

- **WHEN** GET requests to `/users`, `/posts` and `/users?page=2` are made at the same time
- **THEN** 3 separate requests are made

```typescript
await Promise.all([
  client.get('/users'),
  client.get('/posts'),
  client.get('/users?page=2')
])

// THEN 3 separate requests made
expect(mockAxios.history.get).toHaveLength(3)
```

#### Scenario: Deduplication key includes method, URL, params, body

- **WHEN** two GET requests to `/users` with different `params` and two POST requests to `/users` with different bodies are made at the same time
- **THEN** 4 separate requests are made, 2 of each method

```typescript
await Promise.all([
  client.get('/users', { params: { page: 1 } }),
  client.get('/users', { params: { page: 2 } }),
  client.post('/users', { name: 'John' }),
  client.post('/users', { name: 'Jane' })
])

// THEN 4 separate requests (different params/body)
expect(mockAxios.history.get).toHaveLength(2)
expect(mockAxios.history.post).toHaveLength(2)
```

#### Scenario: Deduplication cleared after response

- **WHEN** a second identical GET request is made after the first one completes
- **THEN** 2 separate requests are made, because they are not concurrent

```typescript
await client.get('/users')
await client.get('/users')  // Second call after first completes

// THEN 2 separate requests (not concurrent)
expect(mockAxios.history.get).toHaveLength(2)
```

#### Scenario: Opt-out of deduplication per request

- **WHEN** two identical GET requests are made at the same time with `deduplicate: false`
- **THEN** 2 separate requests are made despite being identical

```typescript
await Promise.all([
  client.get('/users', { deduplicate: false }),
  client.get('/users', { deduplicate: false })
])

// THEN 2 separate requests despite being identical
expect(mockAxios.history.get).toHaveLength(2)
```

### Requirement: Cache Layer Implementation

The adapter MUST provide pluggable caching with TTL and automatic invalidation.

#### Scenario: Cache hit returns cached response

- **WHEN** a client with a memory cache and a `ttl` of 60000 makes the same GET request twice
- **THEN** the second call is served from the cache and only one request is made

```typescript
const client = createHttpClient({
  cache: {
    adapter: new MemoryCacheAdapter(),
    ttl: 60000  // 1 minute
  }
})

mockAxios.onGet('/users').reply(200, { data: 'users' })

await client.get('/users')
const cachedResponse = await client.get('/users')

// THEN second call served from cache
expect(mockAxios.history.get).toHaveLength(1)
expect(cachedResponse.data).toEqual({ data: 'users' })
```

#### Scenario: Cache respects TTL

- **WHEN** a client with a cache `ttl` of 100ms repeats a GET request 150ms later
- **THEN** the second call makes a new request, because the cache expired

```typescript
const client = createHttpClient({
  cache: { ttl: 100 }  // 100ms
})

await client.get('/users')
await new Promise(resolve => setTimeout(resolve, 150))
await client.get('/users')

// THEN second call made new request (cache expired)
expect(mockAxios.history.get).toHaveLength(2)
```

#### Scenario: POST invalidates cache for resource

- **WHEN** a GET request to `/users` is followed by a POST to `/users` and the same GET again
- **THEN** the POST invalidates the cache and the second GET makes a new request

```typescript
await client.get('/users')
await client.post('/users', { name: 'John' })
await client.get('/users')

// THEN POST invalidated cache, second GET made new request
expect(mockAxios.history.get).toHaveLength(2)
expect(mockAxios.history.post).toHaveLength(1)
```

#### Scenario: Cache key excludes body for GET requests

- **WHEN** the same GET request is made twice with the same `params`
- **THEN** the second one is a cache hit, because the params are included in the key, and only one request is made

```typescript
await client.get('/search', { params: { q: 'test' } })
await client.get('/search', { params: { q: 'test' } })

// THEN cache hit (params included in key)
expect(mockAxios.history.get).toHaveLength(1)
```

#### Scenario: Custom cache adapter

- **WHEN** a client is created with a `cache.adapter` that implements `CacheAdapter`
- **THEN** the custom adapter is used for caching

```typescript
class CustomCacheAdapter implements CacheAdapter {
  async get<T>(key: string): Promise<T | null> {
    return localStorage.getItem(key) as T
  }
  async set<T>(key: string, value: T, ttl?: number): Promise<void> {
    localStorage.setItem(key, value)
  }
  async delete(key: string): Promise<void> {
    localStorage.removeItem(key)
  }
  async clear(): Promise<void> {
    localStorage.clear()
  }
}

const client = createHttpClient({
  cache: { adapter: new CustomCacheAdapter() }
})

// THEN custom adapter is used for caching
```

#### Scenario: Opt-out of caching per request

- **WHEN** a cached GET request is repeated with `cache: false`
- **THEN** the second request is made despite the cache being available

```typescript
await client.get('/users')
await client.get('/users', { cache: false })

// THEN second request made despite cache available
expect(mockAxios.history.get).toHaveLength(2)
```

### Requirement: Error Transformation

The adapter MUST transform axios errors into contract-compliant error taxonomy.

#### Scenario: Network error transformed to NetworkError

- **WHEN** axios reports a network error for a request
- **THEN** the request rejects with `NetworkError`

```typescript
mockAxios.onGet('/users').networkError()

await expect(client.get('/users')).rejects.toThrow(NetworkError)
```

#### Scenario: Timeout error transformed to TimeoutError

- **WHEN** axios reports a timeout for a request
- **THEN** the request rejects with `TimeoutError`

```typescript
mockAxios.onGet('/users').timeout()

await expect(client.get('/users')).rejects.toThrow(TimeoutError)
```

#### Scenario: HTTP error status transformed to ResponseError

- **WHEN** the server answers a request with 404 and a body
- **THEN** the request rejects with `ResponseError`, whose `statusCode` is 404 and whose `response.data` is that body

```typescript
mockAxios.onGet('/users').reply(404, { message: 'Not found' })

try {
  await client.get('/users')
} catch (error) {
  expect(error).toBeInstanceOf(ResponseError)
  expect(error.statusCode).toBe(404)
  expect(error.response.data).toEqual({ message: 'Not found' })
}
```

#### Scenario: Request cancellation transformed to CancelError

- **WHEN** the `AbortController` whose signal a request uses is aborted
- **THEN** the request rejects with `CancelError`

```typescript
const controller = new AbortController()
const promise = client.get('/users', { signal: controller.signal })
controller.abort()

await expect(promise).rejects.toThrow(CancelError)
```

#### Scenario: Original axios error preserved as cause

- **WHEN** a request rejects with a transformed error
- **THEN** its `cause` is the original `AxiosError`, with the request's configuration

```typescript
try {
  await client.get('/users')
} catch (error) {
  expect(error.cause).toBeInstanceOf(AxiosError)
  expect(error.cause.config.url).toBe('/users')
}
```

### Requirement: Factory Pattern

The adapter MUST provide a factory for creating pre-configured client instances.

#### Scenario: Factory creates client with shared base config

- **WHEN** a factory with `baseURL`, `timeout` and `headers` creates a client and the client makes a request
- **THEN** the factory's `baseURL` and headers are applied to the request

```typescript
const factory = createHttpClientFactory({
  baseURL: 'https://api.example.com',
  timeout: 5000,
  headers: { 'X-API-Key': 'secret' }
})

const client = factory.createClient()

await client.get('/users')

// THEN baseURL and headers applied
expect(mockAxios.history.get[0].url).toBe('https://api.example.com/users')
expect(mockAxios.history.get[0].headers['X-API-Key']).toBe('secret')
```

#### Scenario: Instance-level config overrides factory config

- **WHEN** a factory with `timeout: 5000` creates a client with `timeout: 10000`
- **THEN** the instance config takes precedence

```typescript
const factory = createHttpClientFactory({
  timeout: 5000
})

const client = factory.createClient({
  timeout: 10000,
  retry: { maxAttempts: 3 }
})

// THEN instance config takes precedence
```

#### Scenario: Multiple clients from same factory are isolated

- **WHEN** a factory creates two clients and a request interceptor is added to the first
- **THEN** the interceptor only affects the first client's requests

```typescript
const client1 = factory.createClient()
const client2 = factory.createClient()

client1.addRequestInterceptor({
  onFulfilled: (config) => {
    config.headers['X-Client'] = '1'
    return config
  }
})

await client1.get('/users')
await client2.get('/users')

// THEN interceptor only affects client1
expect(mockAxios.history.get[0].headers['X-Client']).toBe('1')
expect(mockAxios.history.get[1].headers['X-Client']).toBeUndefined()
```

#### Scenario: Factory with environment presets

- **WHEN** a factory with `production` and `staging` presets creates one client with each preset
- **THEN** each client uses the correct preset

```typescript
const factory = createHttpClientFactory({
  presets: {
    production: { baseURL: 'https://api.prod.com', timeout: 5000 },
    staging: { baseURL: 'https://api.staging.com', timeout: 10000 }
  }
})

const prodClient = factory.createClient({ preset: 'production' })
const stagingClient = factory.createClient({ preset: 'staging' })

// THEN each client uses correct preset
```

### Requirement: Type Safety

The adapter MUST preserve full generic type information throughout request/response cycle.

#### Scenario: Response data typed correctly

- **WHEN** `client.get<User>('/users/1')` resolves
- **THEN** TypeScript infers `response.data` as `User`

```typescript
interface User {
  id: number
  name: string
}

const response = await client.get<User>('/users/1')

// THEN TypeScript infers response.data as User
const userId: number = response.data.id  // No type error
const userName: string = response.data.name  // No type error
```

#### Scenario: Request body typed correctly

- **WHEN** `client.post<User, CreateUserRequest>('/users', body)` is called
- **THEN** TypeScript validates the structure of the body

```typescript
interface CreateUserRequest {
  name: string
  email: string
}

const body: CreateUserRequest = { name: 'John', email: 'john@example.com' }
await client.post<User, CreateUserRequest>('/users', body)

// THEN TypeScript validates body structure
```

#### Scenario: Error types are generic

- **WHEN** `client.get<User, ApiError>('/users/1')` rejects with a `ResponseError`
- **THEN** its `response.data` is typed as `ApiError`

```typescript
interface ApiError {
  code: string
  message: string
}

try {
  await client.get<User, ApiError>('/users/1')
} catch (error) {
  if (error instanceof ResponseError) {
    const apiError: ApiError = error.response.data  // Typed
    console.log(apiError.code)
  }
}
```
