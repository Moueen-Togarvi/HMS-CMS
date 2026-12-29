const crypto = require('crypto')
const pool = require('./pool')

const quote = (name) => `"${name}"`
const newId = () => crypto.randomBytes(12).toString('hex')

// Unset columns are left out of the row, so the API does not send nulls
function clean(row) {
    return row && Object.fromEntries(Object.entries(row).filter(([, value]) => value !== null))
}

function cast(key, { type, values }, value) {
    if (value === null || (value === '' && type !== 'text')) return null
    if (type === 'number') {
        const number = Number(value)
        if (!Number.isFinite(number)) throw new Error(`${key} must be a number.`)
        return number
    }
    if (type === 'date') {
        const date = new Date(value)
        if (Number.isNaN(date.getTime())) throw new Error(`${key} must be a valid date.`)
        return date
    }
    const text = String(value)
    if (values && !values.includes(text)) throw new Error(`${key} must be one of: ${values.join(', ')}.`)
    return text
}

// Small query helper for one table. `columns` lists every column a caller may
// write; anything else in the input is ignored.
function defineTable(table, columns) {
    const name = quote(table)

    function readValues(input) {
        const values = {}
        for (const [key, column] of Object.entries(columns)) {
            if (input[key] === undefined) continue
            values[key] = cast(key, column, input[key])
            if (column.required && (values[key] === null || values[key] === '')) throw new Error(`${key} is required.`)
        }
        return values
    }

    // where: { column: value } or { column: { from, to } }
    function whereSql(where, joiner = ' AND ') {
        const params = []
        const parts = []
        for (const [key, value] of Object.entries(where)) {
            if (value && typeof value === 'object') {
                params.push(value.from, value.to)
                parts.push(`${quote(key)} BETWEEN $${params.length - 1} AND $${params.length}`)
            } else {
                params.push(value ?? null)
                parts.push(`${quote(key)} = $${params.length}`)
            }
        }
        return { sql: parts.length ? ` WHERE ${parts.join(joiner)}` : '', params }
    }

    async function find(where = {}, orderBy = '"createdAt"') {
        const { sql, params } = whereSql(where)
        const { rows } = await pool.query(`SELECT * FROM ${name}${sql} ORDER BY ${orderBy}`, params)
        return rows.map(clean)
    }

    async function findOne(where) {
        const { sql, params } = whereSql(where)
        const { rows } = await pool.query(`SELECT * FROM ${name}${sql} LIMIT 1`, params)
        return clean(rows[0]) || null
    }

    // First row that matches any of the given columns
    async function findAny(where) {
        const { sql, params } = whereSql(where, ' OR ')
        const { rows } = await pool.query(`SELECT * FROM ${name}${sql} LIMIT 1`, params)
        return clean(rows[0]) || null
    }

    async function create(input) {
        const values = { _id: newId() }
        for (const [key, column] of Object.entries(columns)) {
            const fallback = typeof column.default === 'function' ? column.default() : column.default
            const value = input[key] === undefined || input[key] === null ? fallback : cast(key, column, input[key])
            if (column.required && (value === undefined || value === null || value === '')) throw new Error(`${key} is required.`)
            if (value !== undefined) values[key] = value
        }
        const keys = Object.keys(values)
        const { rows } = await pool.query(
            `INSERT INTO ${name} (${keys.map(quote)}) VALUES (${keys.map((_, i) => `$${i + 1}`)}) RETURNING *`,
            Object.values(values)
        )
        return clean(rows[0])
    }

    async function update(id, input) {
        const values = readValues(input)
        const keys = Object.keys(values)
        const sets = [...keys.map((key, i) => `${quote(key)} = $${i + 2}`), '"updatedAt" = now()']
        const { rows } = await pool.query(
            `UPDATE ${name} SET ${sets.join(', ')} WHERE "_id" = $1 RETURNING *`,
            [id, ...Object.values(values)]
        )
        return clean(rows[0]) || null
    }

    async function remove(id) {
        await pool.query(`DELETE FROM ${name} WHERE "_id" = $1`, [id])
    }

    async function count(where = {}) {
        const { sql, params } = whereSql(where)
        const { rows } = await pool.query(`SELECT count(*)::int AS total FROM ${name}${sql}`, params)
        return rows[0].total
    }

    // Replaces the id in rows[key] with the row it points to, holding only the
    // given fields. It becomes null when that row has been deleted.
    async function fillIn(rows, key, fields) {
        const ids = [...new Set(rows.map((row) => row[key]).filter(Boolean))]
        const found = ids.length
            ? (await pool.query(`SELECT ${['_id', ...fields].map(quote)} FROM ${name} WHERE "_id" = ANY($1)`, [ids])).rows
            : []
        const byId = new Map(found.map((row) => [row._id, clean(row)]))
        return rows.map((row) => ({ ...row, [key]: byId.get(row[key]) || null }))
    }

    return { find, findOne, findAny, findById: (id) => findOne({ _id: id }), create, update, remove, count, fillIn }
}

module.exports = defineTable
