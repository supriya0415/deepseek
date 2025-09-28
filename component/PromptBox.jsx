import Image from 'next/image';
import React, { useEffect, useState } from 'react';
import { assets } from '../assets/assets';
import { useAppContext } from '../context/AppContext';
import toast from 'react-hot-toast';
import axios from 'axios';

const PromptBox = ({ setisLoading, isloading }) => {
  const [prompt, setPrompt] = useState('');
  const { user, chats, setChats, selectedChat, setSelectedChat } = useAppContext();

  useEffect(() => {
    console.log("PromptBox: selectedChat =", selectedChat);
  }, [selectedChat]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendPrompt(e);
    }
  };
  
  const sendPrompt = async (e) => {
    e.preventDefault();

    if (!user) return toast.error("Please login to continue");
    if (isloading) return toast.error("Already sending a message");
    if (!selectedChat) return toast.error("No chat selected.");

    const promptCopy = prompt;
    setPrompt('');
    setisLoading(true);

    const userMessage = {
        role: "user",
        content: promptCopy,
        timestamps: Date.now(),
    };

    // Optimistically update the chat state
    setSelectedChat((prev) => {
        if (!prev) return prev;
        return {
            ...prev,
            messages: [...prev.messages, userMessage],
        };
    });

    try {
        // Send request to the backend
        const { data } = await axios.post('/api/chat/ai', {
            chatId: selectedChat._id,
            prompt: promptCopy,
        });

        if (data.success) {
            const message = data.data.content;
            const messageTokens = message.split(" ");  // Split response into tokens

            let assistantMessage = {
                role: "assistant",
                content: "",
                timestamps: Date.now(),
            };

            // Add assistant's empty message
            setSelectedChat((prev) => {
                if (!prev) return prev;
                const updatedMessages = [
                    ...prev.messages.slice(0, -1),  // Remove the previous assistant message
                    { ...assistantMessage },         // Add the new assistant message
                ];
                return { ...prev, messages: updatedMessages };
            });

            // Update assistant's message progressively
            for (let i = 0; i < messageTokens.length; i++) {
                setTimeout(() => {
                    assistantMessage.content = messageTokens.slice(0, i + 1).join(" ");
                    setSelectedChat((prev) => {
                        if (!prev) return prev;
                        const updatedMessages = [
                            ...prev.messages.slice(0, -1),
                            { ...assistantMessage },
                        ];
                        return { ...prev, messages: updatedMessages };
                    });
                }, 100 * i);
            }
        } else {
            toast.error(data.message || "Something went wrong.");
        }
    } catch (error) {
        toast.error(error.message || "An error occurred while sending the prompt.");
    } finally {
        setisLoading(false);
    }
};


  

  return (
    <div>
      <form onSubmit={sendPrompt} className={`w-full ${selectedChat?.messages.length>0 ? "max-w-3xl" : "max-w-2xl"} bg-[#404045] p-4 rounded-3xl mt-4 transition-all`}>
      <textarea
    onKeyDown={handleKeyDown}
    className='outline-none w-full resize-none overflow-hidden break-words bg-transparent'
    placeholder='Message DeepSeek'
    required
    rows={2}
    onChange={(e) => setPrompt(e.target.value)} 
    value={prompt} 
  />
  <div className='flex items-center justify-between text-sm'>
    <div className='flex items-center gap-2'>
      <p className='flex items-center gap-2 text-xs border border-gray-300/40 px-2 py-1 rounded-full cursor-pointer hover:bg-gray-500/20 transition'>
        <Image src={assets.deepthink_icon} alt='DeepThink Icon' className='h-5'/>
        DeepThink (R1)
      </p>
      <p className='flex items-center gap-2 text-xs border border-gray-300/40 px-2 py-1 rounded-full cursor-pointer hover:bg-gray-500/20 transition'>
        <Image src={assets.search_icon} alt='Search Icon' className='h-5'/>
        Search
      </p>
    </div>
    <div className='flex items-center gap-2'>
      <Image src={assets.pin_icon} alt='Pin Icon' className='w-4 cursor-pointer'/>
      <button disabled={!prompt} className={`${prompt ? "bg-primary cursor-pointer" : "bg-[#71717a] cursor-not-allowed"} rounded-full p-2`}>
        <Image src={prompt ? assets.arrow_icon : assets.arrow_icon_dull} alt='Send Icon' className='w-3.5'/>
      </button>
    </div>
  </div>
      </form>
    </div>
  );
};

export default PromptBox;
