// One field's problem, used later for validation errors
export type FieldError = {
  field: string;
  message: string;
};

// Our own error type: a normal Error + an HTTP status code
export class AppError extends Error {
  statusCode: number;
  errors: FieldError[] | undefined;
  code: string | undefined;

  constructor(
    message: string,
    statusCode = 500,
    errors?: FieldError[],
    code?: string
  ) {
    super(message); // sets error.message
    this.statusCode = statusCode;
    this.errors = errors;
    this.code = code;
  }
}