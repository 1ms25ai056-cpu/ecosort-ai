package com.ecosort;

import jakarta.persistence.*;

/** One e-waste item type and its recycling guidance. Public fields keep the code short for beginners. */
@Entity
public class Guide {
    @Id public String id;                 // e.g. "phone"
    public String name;                   // e.g. "Mobile phone"
    public String category;               // e.g. "Small IT / telecom equipment"
    @Column(length = 600) public String impact;
    @Column(length = 600) public String handling;
    public boolean specialDisposal;
    @Column(length = 600) public String procedure;
    @Column(length = 400) public String keywords;   // comma-separated, used for voice/text search
}
