import {request} from 'supertest';
import { describe, it, expect, beforeEach } from '@jest/globals'; 
import * as app from '../../server/index.js'

describe('/api/auth',() => {
    beforeEach(() => {
        app.resetUsers();
    });

    describe('POST /users', () => { 
        it('crée un utilisateur et renvoie 201', async () => {
            const res = await request(app)
            .post('/users')
            .send({name: 'nas', email: "nas@gmail.com"})
            .expect('Content-Type', /json/)
            .expect(201);

            expect(res.body).toMatchObjet({
                id:1,
                name:'nas',
                email:'nas@gmail.com'
            });
        });

    })

})
