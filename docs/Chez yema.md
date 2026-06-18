# Chez yema

Beta version.  
Shez-yema is a food application,where we have 3 mobile applications: the chef, the drivers, the client, and a web application for the admin of the system. 

## The workflow

#### The client 

To join the app as a user, you sign-up with your email or your phone number.  
Each user will join the app as a client, and he has the ability to apply to become a chef or delivery man.  
The client  can go to the store and order food.  
There's two MODES to order : 

* Order now : include the food that’s ready to be delivered   
* Reserve : include the food that is not ready on the same day but it will be cooked on the next 3 days 

On both of the two modes the client can filter the food by city and chef and category.  
can pay cash or you can pay by credit card.  
All the users can apply to become driver or chafe ,they should just fill out the form and submit the required documents. 

#### Admin: 

Admin manage the clients and the chiefs and the drivers :   
The request of the drivers and the chefs will be sent to the admin to verify and approve it. 

#### the chef 

Can create dishes for the same day or schedule them for the next 3 days,then publish them on the store.   
Can publish dishes to the store with his price, and the application automatically adds the profit margin to the original price.  
Every chef has a chef wallet,it’s in-app balance, which is used to cover platform service fees to schedule dishes or accept orders. 

#### The driver 

Resaving the nearest order, he picks the other from the chef, pays the dish if it's in cash, but if it is by card he will pick it and deliver it to the client without paying anything.

## Tech Stack

| Category | Technology/Framework |
| :---- | :---- |
| Framework | Next.js (App Router) |
| Language | TypeScript (strict) |
| Auth (Identity) | Supabase auth |
| Auth (Authorization) | RBAC |
| Database | PostgreSQL via Supabase |
| ORM | Drizzle ORM |
| UI | shadcn/ui \+ Tailwind CSS v4 |
| Validation | Zod |

