/**
 * Format a date to show month, day, and year
 * @param date The date to format
 * @returns Formatted date string (e.g., "January 1, 2023")
 */
export function formatDate(date: Date): string {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });
}

/**
 * Format time to show hours and minutes with AM/PM
 * @param date The date to extract time from
 * @returns Formatted time string (e.g., "3:30 PM")
 */
export function formatTime(date: Date): string {
  return new Date(date).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

/**
 * Format a time range between two dates
 * @param startDate Start date and time
 * @param endDate End date and time
 * @returns Formatted time range (e.g., "3:30 PM - 4:30 PM")
 */
export function formatTimeRange(startDate: Date, endDate: Date): string {
  const start = formatTime(startDate);
  const end = formatTime(endDate);
  return `${start} - ${end}`;
}

/**
 * Get a human-readable relative time string
 * @param date The date to compare to now
 * @returns Relative time string (e.g., "2 hours ago", "in 3 days")
 */
export function getRelativeTimeString(date: Date): string {
  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays > 0) {
    return diffDays === 1 ? 'tomorrow' : `in ${diffDays} days`;
  }
  
  if (diffHours > 0) {
    return diffHours === 1 ? 'in 1 hour' : `in ${diffHours} hours`;
  }
  
  if (diffMins > 0) {
    return diffMins === 1 ? 'in 1 minute' : `in ${diffMins} minutes`;
  }
  
  if (diffSecs > 0) {
    return 'starting soon';
  }
  
  // Past events
  const absDiffSecs = Math.abs(diffSecs);
  const absDiffMins = Math.floor(absDiffSecs / 60);
  const absDiffHours = Math.floor(absDiffMins / 60);
  const absDiffDays = Math.floor(absDiffHours / 24);

  if (absDiffDays > 0) {
    return absDiffDays === 1 ? 'yesterday' : `${absDiffDays} days ago`;
  }
  
  if (absDiffHours > 0) {
    return absDiffHours === 1 ? '1 hour ago' : `${absDiffHours} hours ago`;
  }
  
  if (absDiffMins > 0) {
    return absDiffMins === 1 ? '1 minute ago' : `${absDiffMins} minutes ago`;
  }
  
  return 'just now';
}

/**
 * Calculate duration between two dates in minutes
 * @param startDate Start date and time
 * @param endDate End date and time
 * @returns Duration in minutes
 */
export function getDurationMinutes(startDate: Date, endDate: Date): number {
  const diffMs = endDate.getTime() - startDate.getTime();
  return Math.floor(diffMs / (1000 * 60));
}

/**
 * Format duration in a human readable format
 * @param minutes Duration in minutes
 * @returns Formatted duration string (e.g., "1 hour 30 minutes")
 */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  
  if (hours === 0) {
    return `${mins} minute${mins !== 1 ? 's' : ''}`;
  }
  
  if (mins === 0) {
    return `${hours} hour${hours !== 1 ? 's' : ''}`;
  }
  
  return `${hours} hour${hours !== 1 ? 's' : ''} ${mins} minute${mins !== 1 ? 's' : ''}`;
} 