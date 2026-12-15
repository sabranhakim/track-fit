export type Exercise = {
  id: string;
  name: string;
  createdAt: string;
};

export type WorkoutSet = {
  id: string;
  sessionId: string;
  exerciseId: string;
  index: number;
  reps: number;
  weightKg?: number;
};

export type WorkoutSession = {
  id: string;
  date: string;
  durationMin?: number;
  note?: string;
  createdAt: string;
};

export type Store = {
  version: 1;
  exercises: Exercise[];
  sessions: WorkoutSession[];
  sets: WorkoutSet[];
};
