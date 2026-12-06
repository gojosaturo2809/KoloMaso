export function formatAriary(amount: number): string {
  return `${new Intl.NumberFormat('fr-FR').format(amount)} Ar`
}

export function formatDate(date: string | Date): string {
  const parsedDate = typeof date === 'string'
    ? new Date(date)
    : date

  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(parsedDate)
}