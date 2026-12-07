import { useRouteError, isRouteErrorResponse } from "react-router-dom";

import { useTranslation } from "../../lib";

/**
 * Error boundary component for handling route errors
 */
function ErrorBoundary() {
  const error = useRouteError();
  const { t } = useTranslation();

  let errorMessage: string;
  let errorStatus: string | number = "";

  if (isRouteErrorResponse(error)) {
    errorMessage = error.statusText || error.data?.message || t("common.error");
    errorStatus = error.status;
  } else if (error instanceof Error) {
    errorMessage = error.message;
  } else if (typeof error === "string") {
    errorMessage = error;
  } else {
    errorMessage = t("common.error");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-lg">
        <div className="text-center">
          <div className="mb-4 text-6xl text-red-500">⚠️</div>

          {errorStatus && (
            <h1 className="mb-2 text-3xl font-bold text-gray-800">
              {errorStatus}
            </h1>
          )}

          <h2 className="mb-4 text-xl font-semibold text-gray-700">
            {t("common.error")}
          </h2>

          <p className="mb-6 text-gray-600">{errorMessage}</p>

          <div className="space-y-3">
            <button
              onClick={() => window.location.reload()}
              className="w-full rounded-md bg-blue-600 px-4 py-2 text-white transition-colors hover:bg-blue-700"
            >
              {t("common.retry")}
            </button>

            <button
              onClick={() => window.history.back()}
              className="w-full rounded-md bg-gray-600 px-4 py-2 text-white transition-colors hover:bg-gray-700"
            >
              {t("common.goBack")}
            </button>

            <a
              href="/"
              className="block w-full rounded-md bg-green-600 px-4 py-2 text-center text-white transition-colors hover:bg-green-700"
            >
              {t("common.goHome")}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ErrorBoundary;
