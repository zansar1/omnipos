import { supabase } from './supabase';

export async function generateMenuData(description, apiKey) {
  const prompt = `
    Act as a restaurant consultant. Generate a menu for a "${description}".
    If the user specifies a number of items, STRICTLY follow that number.
    Return ONLY valid JSON with no markdown formatting.
    Structure:
    {
      "categories": [
        {
          "name": "Category Name (e.g. Tacos)",
          "products": [
            { "name": "Product Name", "price": 10.99 }
          ]
        }
      ]
    }
  `;

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7
      })
    });

    const data = await response.json();
    if (data.error) throw new Error(data.error.message);

    let content = data.choices[0].message.content;
    content = content.replace(/```json/g, '').replace(/```/g, '');
    
    return JSON.parse(content);
  } catch (err) {
    console.error("AI Error:", err);
    throw err;
  }
}

export async function saveGeneratedMenu(menuData, orgId) {
  if (!menuData || !menuData.categories) return;

  const results = { categories: 0, products: 0 };

  for (const cat of menuData.categories) {
    const { data: catData, error: catError } = await supabase
      .from('categories')
      .insert([{ name: cat.name, organization_id: orgId }])
      .select()
      .single();

    if (catError) continue;
    results.categories++;

    if (cat.products && cat.products.length > 0) {
      const productsToInsert = cat.products.map(p => ({
        name: p.name,
        price: p.price,
        category_id: catData.id,
        organization_id: orgId
      }));

      const { data: prodData, error: prodError } = await supabase
        .from('products')
        .insert(productsToInsert)
        .select();

      if (!prodError) results.products += prodData.length;
    }
  }
  return results;
}

// THIS MUST BE HERE
export async function clearOrgMenu(orgId) {
  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('organization_id', orgId);

  if (error) throw error;
  return true;
}

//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