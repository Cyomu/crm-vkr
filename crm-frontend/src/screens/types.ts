export type Ctx = {
  flash: (msg: string, type?: 'ok' | 'err') => void;
  navigate: (path: string) => void;
};
