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
import Footer from "@/components/Footer"

Amplify.configure(outputs);

// const client = generateClient<Schema>();
  
export default function App() {
//   const [todos, setTodos] = useState<Array<Schema["Todo"]["type"]>>([]);

//   function listTodos() {
//     client.models.Todo.observeQuery().subscribe({
//       next: (data) => setTodos([...data.items]),
              
  //   });
  // }
    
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
    
    return (
      <main>
        <StagingBar stagingVersion={1} path={19} release={12.6} lastBuild="04/14/2025" />
        <TopNavBar username="first-intial.last-name" isLoggedIn= {true} />
        <MainContent />
        <Footer />
    </main>
  )
}