export const haptic = (pattern) => navigator.vibrate?.(pattern)

export const HAPTIC = {
  tap:     10,
  confirm: 30,
  success: [30, 20, 30],
  error:   [50, 30, 50],
}
