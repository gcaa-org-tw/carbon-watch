declare module '#records-data/summary.json' {
  const summary: import('~/types/records').CompanyRecordsSummary[]
  export default summary
}

declare module '#records-data/dates.json' {
  const dates: import('~/types/records').RecordsDates
  export default dates
}

declare module '#records-data/reports.json' {
  const reports: import('~/types/records').RecordsReports
  export default reports
}

declare module '#records-data/companies/*.json' {
  const records: import('~/types/records').CompanyRecords
  export default records
}
