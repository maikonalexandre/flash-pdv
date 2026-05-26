import { APIResponse } from "@/_types/api"
import { Table } from "@/_types/table"
import { api } from "@/config/axios"

const list = async () => {
  const response = await api.get<APIResponse<Table[]>>('/table')
  return response.data
}

export const TableService = { list }