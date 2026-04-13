import { listIncidentsForOng } from './incident.service.js'

export async function listProfileIncidents(ongId: string, page: number) {
  return listIncidentsForOng(ongId, page)
}
