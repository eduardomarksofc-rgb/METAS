export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
}

export function formatDate(dateString: string): string {
  if (!dateString) return '';
  const [year, month, day] = dateString.split('-');
  return `${day}/${month}/${year}`;
}

export function formatMonth(monthString: string): string {
  if (!monthString) return '';
  const [year, month] = monthString.split('-');
  const monthNames: { [key: string]: string } = {
    '01': 'Jan',
    '02': 'Fev',
    '03': 'Mar',
    '04': 'Abr',
    '05': 'Mai',
    '06': 'Jun',
    '07': 'Jul',
    '08': 'Ago',
    '09': 'Set',
    '10': 'Out',
    '11': 'Nov',
    '12': 'Dez'
  };
  return `${monthNames[month] || month}/${year.substring(2)}`;
}

export function formatMonthFull(monthString: string): string {
  if (!monthString) return '';
  const [year, month] = monthString.split('-');
  const monthNames: { [key: string]: string } = {
    '01': 'Janeiro',
    '02': 'Fevereiro',
    '03': 'Março',
    '04': 'Abril',
    '05': 'Maio',
    '06': 'Junho',
    '07': 'Julho',
    '08': 'Agosto',
    '09': 'Setembro',
    '10': 'Outubro',
    '11': 'Novembro',
    '12': 'Dezembro'
  };
  return `${monthNames[month] || month} de ${year}`;
}

export function getMonthFromDate(dateString: string): string {
  if (!dateString) return '';
  return dateString.substring(0, 7); // Returns YYYY-MM
}

export function getHexAlpha(hex: string, alpha: number): string {
  // Simple hex to rgba
  const hexClean = hex.replace('#', '');
  const r = parseInt(hexClean.substring(0, 2), 16);
  const g = parseInt(hexClean.substring(2, 4), 16);
  const b = parseInt(hexClean.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getDefaultWorkingDays(monthString: string): string[] {
  if (!monthString) return [];
  const [yearStr, monthStr] = monthString.split('-');
  const year = parseInt(yearStr);
  const month = parseInt(monthStr) - 1; // 0-indexed in JS
  
  const workingDays: string[] = [];
  const date = new Date(year, month, 1);
  
  while (date.getMonth() === month) {
    const dayOfWeek = date.getDay(); // 0 is Sunday, 1 is Monday, ...
    if (dayOfWeek !== 0) { // Sunday is not a working day by default
      const dayStr = String(date.getDate()).padStart(2, '0');
      workingDays.push(`${yearStr}-${monthStr}-${dayStr}`);
    }
    date.setDate(date.getDate() + 1);
  }
  return workingDays;
}

export function getWorkingDaysRemaining(workingDays: string[], monthString: string): string[] {
  if (!workingDays || workingDays.length === 0) return [];
  
  // Use today's date in YYYY-MM-DD format (local time)
  // Standard format YYYY-MM-DD
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  const todayStr = `${yyyy}-${mm}-${dd}`;
  
  const todayMonth = todayStr.substring(0, 7);
  
  if (monthString < todayMonth) {
    // Past month
    return [];
  } else if (monthString > todayMonth) {
    // Future month
    return workingDays;
  } else {
    // Current month, return only days >= today
    return workingDays.filter(day => day >= todayStr);
  }
}

