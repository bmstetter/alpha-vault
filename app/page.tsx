"use client";

import { useAuthenticator } from "@aws-amplify/ui-react";
import { useState, useEffect } from "react";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";
import "./../app/app.css";
import { Amplify } from "aws-amplify";
import outputs from "@/amplify_outputs.json";
import "@aws-amplify/ui-react/styles.css";
import StagingBar from "@/components/StagingBar";
import TopNavBar from "@/components/TopNavBar";
import MainContent from "@/components/MainContent";
import Footer from "@/components/Footer";
import { ApiKey } from "aws-cdk-lib/aws-apigateway";
import { userAgent } from "next/server";

Amplify.configure(outputs);

const client = generateClient<Schema>();



  
export default function App() {
  const [QRCodes, setQRCodes] = useState<Schema["QRCode"]["type"][]>([]);


useEffect(() => {
    const fetchQRCodes = async () => {
      const { data, errors } = await client.models.QRCode.list();
      if (data) setQRCodes(data);
      if (errors) console.error(errors);
    };

fetchQRCodes();
  }, []);

    
  // const { user, signOut } = useAuthenticator();


  // useEffect(() => {
  //   listTodos();
  // }, []);

  // function createTodo() {
  //   client.models.Todo.create({
  //     content: window.prompt("Todo content"),
  //   });
  // }
  // function deleteTodo(id: string) {
  //   client.models.Todo.delete({ id })
// }
// const { data: todos } = await client.models.Todo.list()
    
    return (
    <main>
    <StagingBar />
    <TopNavBar />
    <MainContent />
    <Footer />
    

    
<ul>
        {QRCodes.map((qr) => (
          <li key={qr.id}>
            <strong>{qr.text}</strong>
            {qr.imageUrl && (
              <div>
                <img src={qr.imageUrl} alt="QR Code" width={100} />
              </div>
            )}
          </li>
        ))}
      </ul>

    </main>
  );
};