import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { CountdownDocument } from '../../shared/countdowns'

const KEY = ['countdowns'] as const

/** 倒数日数据只读那条隐藏 carrier 任务；未连接 Vikunja 时抛错让界面提示。 */
export function useCountdowns() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const result = await api.getCountdowns()
      if (!result.success) throw new Error(result.error)
      return result.data
    },
  })
}

/** 增删改都传完整文档；成功后直接更新缓存，不整页重载。 */
export function useSaveCountdowns() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (document: CountdownDocument) => {
      const result = await api.saveCountdowns(document)
      if (!result.success) throw new Error(result.error)
      return result.data
    },
    onSuccess: (document) => client.setQueryData(KEY, document),
  })
}
