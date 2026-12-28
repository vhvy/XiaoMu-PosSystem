export class BusinessError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class InvalidInputError extends BusinessError {}
export class NotFoundError extends BusinessError {}
export class ConflictError extends BusinessError {}
export class ForbiddenError extends BusinessError {}
