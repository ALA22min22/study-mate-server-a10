const express = require('express');
const cors = require('cors');
require('dotenv').config()
const app = express();
const port = process.env.PORT || 3000 || "https://study-mate-server-beta.vercel.app";
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');


app.use(cors());
app.use(express.json());

//StudyMate
//HXirXbhgqdpL9CzF
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@meaningfull1.roiudgk.mongodb.net/?appName=meaningfull1`;

const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

// some unusease part But it is important for learning:---------------------------
//  await newUserCollection.updateMany(
//         { PartnerCount: { $type: "string" } },
//         [
//             { $set: { PartnerCount: { $toInt: "$PartnerCount" } } }
//         ]
//     )

// -------------------------------------------------------------------------------


app.get("/", (req, res) => {
    res.send("serve is connected on there port")
})

async function run() {
    try {
        // await client.connect();

        const database = client.db("study_mate");
        const topPartner = database.collection("topPartner");
        const newUserCollection = database.collection("NewUser");
        const requestCollection = database.collection("request");


        

// Dashboard Statistics API
app.get("/admin-stats", async (req, res) => {
    try {
        // ১. total user
        const totalUsers = await newUserCollection.estimatedDocumentCount();

        // ২. total request
        const totalRequests = await requestCollection.estimatedDocumentCount();

        // ৩. chart data base on subject .
        const subjectStats = await newUserCollection.aggregate([
            {
                $group: {
                    _id: "$Subject", 
                    count: { $sum: 1 }
                }
            },
            {
                $project: {
                    _id: 0,
                    name: "$_id",
                    value: "$count"
                }
            }
        ]).toArray();

        // ৪. chart data base on exprience lebel.
        const experienceStats = await newUserCollection.aggregate([
            {
                $group: {
                    _id: "$ExperienceLevel", 
                    count: { $sum: 1 }
                }
            },
            {
                $project: {
                    _id: 0,
                    name: "$_id",
                    value: "$count"
                }
            }
        ]).toArray();

        res.send({
            totalUsers,
            totalRequests,
            subjectStats,
            experienceStats
        });

    } catch (error) {
        console.error(error);
        res.status(500).send({ message: "Error fetching stats" });
    }
});
// ----------------------------------------------------


        //top-partners:
        app.get("/top-partners", async (req, res) => {
            const cursor = topPartner.find();
            const result = await cursor.toArray();
            res.send(result);
        })
        app.get("/top-partners/:id", async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) };
            const result = await topPartner.findOne(query);
            // const result = await cursor.toArray();
            res.send(result);
        })

        //New-User:
        app.post("/user", async (req, res) => {
            const recived = req.body;
            const result = await newUserCollection.insertOne(recived);
            res.send(result)
        })  
        app.get("/user/:id", async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) };
            const result = await newUserCollection.findOne(query);
            res.send(result);
        })
        app.get("/user", async(req, res)=> {
            const subject = req.query.subject;
            const sort = req.query.sort;

            const query = {};
            if(subject){
                query.Subject = {$regex: subject, $options: "i"};
            }

            const order = sort === "asc"? 1 : -1;

            const result = await newUserCollection.find(query).sort({ExperienceLevel: order}).toArray();
            res.send(result);
        })
        


        //request collection:
        app.post("/request", async (req, res) => {
            const recived = req.body;

            const partnerId = req.body.partnerId;
            const RequesterEmail = req.body.RequesterEmail
            const query = { partnerId: partnerId, RequesterEmail: RequesterEmail };
            const existingRequestUser = await requestCollection.findOne(query);

            if (existingRequestUser) {
                res.send({ message: "The reques existingRequestUser is already exist" })
            }
            else {
                //update
                await newUserCollection.updateOne(
                    { _id: new ObjectId(recived.partnerId) },
                    { $inc: { PartnerCount: 1 } }
                )

                const result = await requestCollection.insertOne(recived);
                res.json(result);
            }
        })

        app.get("/request", async (req, res) => {

            const RequesterEmail = req.query.RequesterEmail;
            const query = {};
            if (RequesterEmail) {
                query.RequesterEmail = RequesterEmail;
            }


            const cursor = requestCollection.find(query);
            const result = await cursor.toArray();
            res.send(result);
        })
        app.delete("/request/:id", async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) };
            const result = await requestCollection.deleteOne(query);
            res.send(result);
        })
        app.get("/request/:id", async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) };
            const result = await requestCollection.findOne(query);
            res.send(result);
        })
        app.patch("/request/:id", async (req, res) => {
            const id = req.params.id;
            const recived = req.body;
            delete recived._id;
            const query = { _id: new ObjectId(id) };
            const update = {
                $set: recived,
            }
            const request = await requestCollection.updateOne(query, update);
            res.send(request);
        })


        //-------------------------------------------------------------------------- 

        // Send a ping to confirm a successful connection
        // await client.db("admin").command({ ping: 1 });
        console.log("Pinged your deployment. You successfully connected to MongoDB!");
    }
    finally {

    }
}
run().catch(console.dir);

app.listen(port, () => {
    console.log(`server is running on this port: ${port}`)
})