export interface Contribution {
  readonly date: string;
  readonly description: string;
}

export interface Collaborator {
  readonly name: string;
  readonly url: string;
  readonly contributions: readonly Contribution[];
}

export const collaborators: readonly Collaborator[] = [];
