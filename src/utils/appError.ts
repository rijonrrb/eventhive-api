export type AppErrorDetail = {
  field: string;
  message: string;
};

export class AppError extends Error {
  statusCode: number;
  errors?: AppErrorDetail[];

  constructor(message: string, statusCode: number, errors?: AppErrorDetail[]) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    if (errors !== undefined) {
        this.errors = errors;
    }
  }
}
