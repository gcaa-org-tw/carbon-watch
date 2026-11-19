export const useRecordsPeriod = () =>
  useState('records-period', () => ({ start: RECORDS_DEFAULT_START, end: RECORDS_LAST_YEAR }))
