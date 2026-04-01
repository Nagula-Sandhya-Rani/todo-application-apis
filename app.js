const express = require('express')
const path = require('path')
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')

const app = express()
app.use(express.json())
const dbPath = path.join(__dirname, 'todoApplication.db')

let db = null

const initializeDBAndServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })
    app.listen(3000, () => {
      console.log('Server Running at http://localhost:3000/')
    })
  } catch (e) {
    console.log(`DB Error: ${e.message}`)
    process.exit(1)
  }
}
initializeDBAndServer()

//GET API for Different Scenarios
const hasPriorityAndStatusProperties = requestQuery => {
  return (
    requestQuery.priority !== undefined && requestQuery.status !== undefined
  )
}

const hasPriorityProperty = requestQuery => {
  return requestQuery.priority !== undefined
}

const hasStatusProperty = requestQuery => {
  return requestQuery.status !== undefined
}

app.get('/todos/', async (request, response) => {
  let data = null
  let getTodosQuery = ''
  const {search_q = '', priority, status} = request.query

  switch (true) {
    case hasPriorityAndStatusProperties(request.query): //if this is true then below query is taken in the code
      getTodosQuery = `
   SELECT
    *
   FROM
    todo 
   WHERE
    todo LIKE '%${search_q}%'
    AND status = '${status}'
    AND priority = '${priority}';`
      break
    case hasPriorityProperty(request.query):
      getTodosQuery = `
   SELECT
    *
   FROM
    todo 
   WHERE
    todo LIKE '%${search_q}%'
    AND priority = '${priority}';`
      break
    case hasStatusProperty(request.query):
      getTodosQuery = `
   SELECT
    *
   FROM
    todo 
   WHERE
    todo LIKE '%${search_q}%'
    AND status = '${status}';`
      break
    default:
      getTodosQuery = `
   SELECT
    *
   FROM
    todo 
   WHERE
    todo LIKE '%${search_q}%';`
  }

  data = await db.all(getTodosQuery)
  response.send(data)
})

//Get Todo API
app.get('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params
  const getTodoQuery = `SELECT
      *
    FROM
      todo
    WHERE
      id = ${todoId};`
  const todo = await db.get(getTodoQuery)
  response.send(todo)
})

//Post Todo API
app.post('/todos/', async (request, response) => {
  const todoDetails = request.body
  const {id, todo, priority, status} = todoDetails
  const addTodoQuery = `INSERT INTO
      todo (id, todo, priority, status)
    VALUES
      (
        ${id},
        '${todo}',
        '${priority}',
        '${status}'
      );`

  const dbResponse = await db.run(addTodoQuery)
  response.send('Todo Successfully Added')
})

//Put Todo API
app.put('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params
  let updatedColumn = ''
  const requestBody = request.body

  switch (true) {
    case requestBody.status !== undefined:
      updatedColumn = 'Status'
      break

    case requestBody.priority !== undefined:
      updatedColumn = 'Priority'
      break

    case requestBody.todo !== undefined:
      updatedColumn = 'Todo'
      break
  }

  const priviousTodoQuery = `
    SELECT * FROM todo
    WHERE id = ${todoId};
  `
  const priviousTodo = await db.get(priviousTodoQuery)

  const {
    todo = priviousTodo.todo,
    priority = priviousTodo.priority,
    status = priviousTodo.status,
  } = request.body

  const updatetodoQuery = `UPDATE
      todo
    SET
      todo = '${todo}',
      priority ='${priority}',
      status = '${status}'
    WHERE
      id = ${todoId};`
  await db.run(updatetodoQuery)
  response.send(`${updatedColumn} Updated`)
})

//Delete Book API
app.delete('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params
  const deleteTodoQuery = `DELETE FROM 
      todo 
    WHERE
      id = ${todoId};`
  await db.run(deleteTodoQuery)
  response.send('Todo Deleted')
})

module.exports = app
