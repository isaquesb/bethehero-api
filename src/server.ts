import { env } from './env.js'
import { buildApp } from './app.js'
import { pgClient } from './db/index.js'

const app = buildApp()

const shutdown = async (signal: string) => {
  app.log.info(`received ${signal}, shutting down gracefully`)
  try {
    await app.close()
    await pgClient.end({ timeout: 5 })
    process.exit(0)
  } catch (err) {
    app.log.error(err, 'error during shutdown')
    process.exit(1)
  }
}

process.on('SIGTERM', () => void shutdown('SIGTERM'))
process.on('SIGINT', () => void shutdown('SIGINT'))

app.listen({ port: env.PORT, host: env.HOST })
  .then((address) => {
    app.log.info(`bethehero-api listening on ${address}`)
  })
  .catch((err) => {
    app.log.error(err)
    process.exit(1)
  })
