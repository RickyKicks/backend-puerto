const express = require('express');
const serverless = require('serverless-http');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, ScanCommand, PutCommand, DeleteCommand, UpdateCommand } = require('@aws-sdk/lib-dynamodb');

const app = express();
app.use(cors());
app.use(express.json());

const client = new DynamoDBClient({ region: 'us-east-1' });
const docClient = DynamoDBDocumentClient.from(client);
const TABLE_NAME = 'inventario-puerto';

app.get('/api/inventory', async (req, res) => {
  try {
    const result = await docClient.send(new ScanCommand({ TableName: TABLE_NAME }));
    res.json(result.Items || []);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/inventory', async (req, res) => {
  try {
    const item = { id: uuidv4(), ...req.body, fechaRegistro: new Date().toISOString() };
    await docClient.send(new PutCommand({ TableName: TABLE_NAME, Item: item }));
    res.json(item);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.patch('/api/inventory/:id', async (req, res) => {
  try {
    const { contenedor, buque, origen, destino, tipo, peso, estado } = req.body;
    await docClient.send(new UpdateCommand({
      TableName: TABLE_NAME,
      Key: { id: req.params.id },
      UpdateExpression: 'set contenedor = :c, buque = :b, origen = :o, destino = :d, tipo = :t, peso = :p, estado = :e, fechaModificacion = :fm',
      ExpressionAttributeValues: {
        ':c': contenedor,
        ':b': buque,
        ':o': origen,
        ':d': destino,
        ':t': tipo,
        ':p': peso,
        ':e': estado,
        ':fm': new Date().toISOString()
      }
    }));
    res.json({ success: true, fechaModificacion: new Date().toISOString() });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/inventory/:id', async (req, res) => {
  try {
    await docClient.send(new DeleteCommand({ TableName: TABLE_NAME, Key: { id: req.params.id } }));
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports.handler = serverless(app);