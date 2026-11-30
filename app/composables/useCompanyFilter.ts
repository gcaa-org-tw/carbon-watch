import type { CompanyData } from '~/types/company'
import companyListData from '~/assets/data/company-list.json'

export const ALL_REGIONS = '全部縣市'

interface CompanyFilterOptions {
  withFocus?: boolean
}

export const useCompanyFilter = ({ withFocus = false }: CompanyFilterOptions = {}) => {
  const route = useRoute()
  const router = useRouter()

  // Initialize filters from URL query parameters
  const filters = ref({
    search: (route.query.search as string) || '',
    region: (route.query.region as string) || '',
    industry: (route.query.industry as string) || ''
  })

  const isMounted = ref(false)
  let keepFocus = false

  const focusId = computed(() => {
    const focus = route.query.focus
    return withFocus && isMounted.value && typeof focus === 'string' ? focus : ''
  })

  // Watch filters and sync to URL query
  watch(
    filters,
    (newFilters) => {
      const query: Record<string, string> = {}
      
      if (keepFocus && focusId.value) {
        query.focus = focusId.value
      }
      keepFocus = false

      if (newFilters.search) {
        query.search = newFilters.search
      }
      if (newFilters.region && newFilters.region !== ALL_REGIONS) {
        query.region = newFilters.region
      }
      if (newFilters.industry && newFilters.industry !== '全部產業') {
        query.industry = newFilters.industry
      }

      const path = route.path.endsWith('/') ? route.path : `${route.path}/`
      router.replace({ path, query })
    },
    { deep: true }
  )

  // Filter companies based on search and filters
  const filteredCompanies = computed(() => {
    let companies = companyListData as CompanyData[]

    // Apply search filter
    if (filters.value.search) {
      const searchLower = filters.value.search.toLowerCase()
      companies = companies.filter(company => 
        company['公司'].toLowerCase().includes(searchLower) ||
        company['公司全名']?.toLowerCase().includes(searchLower)
      )
    }

    // Apply region filter — match the home page map's 排碳縣市分佈 logic:
    // a company belongs to a county if it operates at least one factory there.
    // Using 代表縣市 (single HQ county) would diverge from the map's 企業數
    // because many UBNs have factories outside their registered HQ county.
    if (filters.value.region && filters.value.region !== ALL_REGIONS) {
      companies = companies.filter(company =>
        (company.factoryCounties ?? []).includes(filters.value.region)
      )
    }

    // Apply industry filter
    if (filters.value.industry && filters.value.industry !== '全部產業') {
      companies = companies.filter(company => 
        company['產業分類'] === filters.value.industry
      )
    }

    return companies
  })

  onMounted(() => {
    isMounted.value = true
    const id = focusId.value
    if (!id) return
    const isKnown = (companyListData as CompanyData[]).some(company => company['事業統編'] === id)
    const isShown = filteredCompanies.value.some(company => company['事業統編'] === id)
    if (!isKnown || isShown) return
    keepFocus = true
    filters.value = { search: '', region: '', industry: '' }
  })

  return {
    filters,
    filteredCompanies,
    focusId
  }
}
