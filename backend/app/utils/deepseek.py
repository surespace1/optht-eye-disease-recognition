from openai import OpenAI

client = OpenAI(api_key="sk-", base_url="https://api.deepseek.com")

def deepseek_chat(question):
    name,prob,reslut = question
    response = client.chat.completions.create(
        model="deepseek-chat",
        messages=[
            {"role": "system", "content": "你现在扮演的角色是一名医生，接下来的输入是对病人的眼底医学影像的识别，请给出治疗建议，100字左右"},
            {"role": "user", "content": f"通过医学影像得到的结果为{name},概率{prob}"},
        ],
        stream=False
    )
    response1 = client.chat.completions.create(
        model="deepseek-chat",
        messages=[
            {"role": "system",
             "content": "你现在扮演的角色是一名医生，接下来的输入是对病人的眼底医学影像的识别，请给出治疗建议，100字左右"},
            {"role": "user", "content": f"通过医学影像得到的结果为{question}"},
        ],
        stream=False
    )

    return response.choices[0].message.content