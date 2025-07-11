"use client"; 

import { useState, useEffect } from "react";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";
import "./../app/app.css";
import { Amplify } from "aws-amplify";
import outputs from "@/amplify_outputs.json";
import "@aws-amplify/ui-react/styles.css";
import Header from "@/components/Header"; // your Amplify UI navbar
import MainContent from "@/components/MainContent"; // QR Generator
import Footer from "@/components/Footer"; // Your footer component

Amplify.configure(outputs);

const client = generateClient<Schema>();

export default function App() {
  const [todos, setTodos] = useState<Array<Schema["Todo"]["type"]>>([]);

  function listTodos() {
    client.models.Todo.observeQuery().subscribe({
      next: (data) => setTodos([...data.items]),
    });
  }

  useEffect(() => {
    listTodos();
  }, []);

  function createTodo() {
    client.models.Todo.create({
      content: window.prompt("Todo content"),
    });
  }
  function deleteTodo(id: string) {
    client.models.Todo.delete({ id })
  }
    
    return (
     <main>
      <Header />     
      <MainContent />    
      <Footer />         
    </main>
  )
}