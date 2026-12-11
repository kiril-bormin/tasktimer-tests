export const taskPriorities = ['low', 'medium', 'high'];

export function validateTaskPayload(payload) {
  return typeof payload?.title === 'string'
    && payload.title.trim().length > 0
    && taskPriorities.includes(payload.priority)
    && (payload.description === undefined || typeof payload.description === 'string');
}
