import { describe, expectTypeOf, test } from "vitest";
import type {
    HttpBadRequestError,
    HttpError,
    HttpErrorStatusCode,
    HttpNetworkError,
    HttpNotFoundError,
    HttpRequestConfig,
    HttpResponseError,
    HttpUnauthorizedError,
} from "../index.js";

/**
 * Type-level tests for HTTP error hierarchy.
 * @vitest-environment node
 */

describe("errors", () => {
    describe("Error hierarchy type checking", () => {
        test("HttpError has base properties", () => {
            expectTypeOf<HttpError["name"]>().toEqualTypeOf<string>();
            expectTypeOf<HttpError["message"]>().toEqualTypeOf<string>();
            expectTypeOf<HttpError["request"]>().toMatchTypeOf<Readonly<HttpRequestConfig>>();
            expectTypeOf<HttpError["timestamp"]>().toEqualTypeOf<string>();
        });

        test("HttpNetworkError has code property", () => {
            expectTypeOf<HttpNetworkError["code"]>().toEqualTypeOf<string>();
            expectTypeOf<HttpNetworkError>().toMatchTypeOf<HttpError>();
        });

        test("HttpResponseError has status and data", () => {
            interface ErrorResponse {
                error: string;
                details: string[];
            }

            expectTypeOf<
                HttpResponseError<ErrorResponse>["status"]
            >().toEqualTypeOf<HttpErrorStatusCode>();
            expectTypeOf<HttpResponseError<ErrorResponse>["statusText"]>().toEqualTypeOf<string>();
            expectTypeOf<HttpResponseError<ErrorResponse>["data"]>().toEqualTypeOf<ErrorResponse>();
            expectTypeOf<HttpResponseError<ErrorResponse>>().toMatchTypeOf<HttpError>();
        });

        test("specific error classes have correct status", () => {
            expectTypeOf<HttpBadRequestError["status"]>().toEqualTypeOf<400>();
            expectTypeOf<HttpUnauthorizedError["status"]>().toEqualTypeOf<401>();
            expectTypeOf<HttpNotFoundError["status"]>().toEqualTypeOf<404>();
        });
    });

    describe("Error generic type inference", () => {
        test("error generic type is propagated", () => {
            interface ErrorResponse {
                error: string;
                code: number;
            }

            expectTypeOf<HttpResponseError<ErrorResponse>["data"]>().toEqualTypeOf<ErrorResponse>();
        });
    });

    describe("Error readonly enforcement", () => {
        test("error request property is readonly", () => {
            expectTypeOf<HttpError["request"]>().toMatchTypeOf<Readonly<HttpRequestConfig>>();
        });
    });
});
