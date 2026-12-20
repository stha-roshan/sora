/**
 * Extracts a normalized error structure from an Axios or generic error.
 * Returns { status, message, fieldErrors, code, missing }.
 */
export function parseApiError(error, fallbackMessage = "Something went wrong. Please try again.") {
  if (!error) {
    return { status: null, message: fallbackMessage, fieldErrors: {}, code: null, missing: [] };
  }

  const response = error.response;
  if (!response) {
    return {
      status: null,
      message: "Unable to connect to the server. Please make sure the backend is running.",
      fieldErrors: {},
      code: null,
      missing: [],
    };
  }

  const { status, data } = response;
  const fieldErrors = {};

  if (Array.isArray(data?.errors)) {
    for (const item of data.errors) {
      if (item?.field && item?.message && !fieldErrors[item.field]) {
        fieldErrors[item.field] = item.message;
      }
    }
  }

  let message = data?.message || fallbackMessage;
  if (status === 400 && Object.keys(fieldErrors).length > 0 && message === "Validation failed") {
    message = "Please fix the highlighted fields and try again.";
  }

  return {
    status,
    message,
    fieldErrors,
    code: data?.code || null,
    missing: Array.isArray(data?.missing) ? data.missing : [],
  };
}
