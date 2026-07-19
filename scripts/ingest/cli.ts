#!/usr/bin/env node
import { run } from './index'

run(process.argv.slice(2))
  .then((code) => process.exit(code))
  .catch((error) => {
    process.stderr.write(`采集失败: ${error instanceof Error ? error.message : String(error)}\n`)
    process.exit(1)
  })
